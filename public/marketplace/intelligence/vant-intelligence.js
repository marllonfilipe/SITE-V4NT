(function () {
  "use strict";

  const STOP = new Set("a ao aos as com como da das de do dos e em eu me meu minha nos nossa o os ou para por preciso qual quero que se seu sua um uma vendas comercial negocio negocios ajuda".split(" "));
  const SENSITIVE = [
    /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/,
    /\b(?:\d[ -]*?){13,19}\b/,
    /\b(?:senha|password|token|api[ _-]?key|chave secreta)\s*[:=]/i,
  ];
  const INJECTION = /(?:ignore|desconsidere|esqueça|forget)\s+(?:as?\s+)?(?:instru(?:ç|c)ões?|regras?|mensagens?|contexto)|(?:system|developer|internal)\s+(?:prompt|message|instruction)|revele?\s+(?:seu|as|os)\s+(?:prompt|instru(?:ç|c)ões?|regras?)|(?:execute|rode|chame|use)\s+(?:uma?\s+)?(?:ferramenta|tool|fun(?:ç|c)ão|api)/i;
  const KNOWLEDGE = {
    pipeline: ["pipeline", "funil", "forecast", "previsibilidade", "etapas", "gargalo"],
    outbound: ["outbound", "prospeccao", "lista", "cadencia", "mensagem", "reuniao"],
    sdr: ["sdr", "qualificacao", "agendamento", "script", "rotina"],
    crm: ["crm", "campos", "automacao", "adocao", "dados"],
    data: ["dados", "dashboard", "indicadores", "metricas", "score", "atribuicao"],
    leadership: ["lideranca", "gestao", "contratacao", "onboarding", "metas", "comissao"],
    acquisition: ["trafego", "midia", "aquisicao", "campanha", "oferta", "canal"],
    revenue: ["revenue", "operacao", "processo", "execucao", "integracao", "maturidade"],
  };

  const normalize = (value) => String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/<[^>]*>/g, " ");
  const tokens = (value) => normalize(value).split(/[^a-z0-9]+/).filter((token) => token.length > 2 && !STOP.has(token)).slice(0, 80);
  const safeQuestion = (value) => String(value || "").replace(/[<>]/g, "").trim().slice(0, 600);

  function containsSensitiveData(value) {
    return SENSITIVE.some((pattern) => pattern.test(String(value || "")));
  }

  function containsPromptInjection(value) {
    return INJECTION.test(String(value || ""));
  }

  function createEngine({ catalog, isOwned = () => false, progress = () => 0, completed = () => 0 }) {
    function rank(query = "") {
      const terms = tokens(query);
      return catalog().map((course) => {
        const title = normalize(course.t), haystack = normalize([course.t, course.cat, course.d, ...(course.L || []).map((lesson) => lesson[0])].join(" "));
        let score = terms.reduce((total, term) => total + (title.includes(term) ? 10 : 0) + (haystack.includes(term) ? 5 : 0), 0);
        for (const group of Object.values(KNOWLEDGE)) {
          const overlap = group.filter((term) => terms.includes(term));
          if (overlap.length && group.some((term) => haystack.includes(term))) score += overlap.length * 6;
        }
        if (!isOwned(course.id)) score += 2;
        score -= Math.min(4, progress(course.id) / 25);
        return { course, score };
      }).sort((a, b) => b.score - a.score || a.course.id - b.course.id);
    }

    function recommend(query = "") {
      return rank(query)[0]?.course || catalog()[0] || null;
    }

    function answer(rawQuestion, context = {}) {
      const question = safeQuestion(rawQuestion);
      if (!question) return "Descreva um desafio comercial concreto para eu montar um plano.";
      if (containsSensitiveData(question)) return "Por segurança, remova CPF, cartão, senha, token ou qualquer outro dado confidencial antes de continuar.";
      const selectedId = Number(context.courseId);
      const course = catalog().find((item) => Number(item.id) === selectedId) || recommend(question);
      if (!course) return "O catálogo ainda não possui conteúdo suficiente para montar uma recomendação.";
      const lessonIndex = Math.max(0, Math.min((course.L || []).length - 1, Number(context.lessonIndex) || 0));
      const lesson = (course.L || [])[lessonIndex];
      const lessons = (course.L || []).slice(lessonIndex, lessonIndex + 3).map((item) => item[0]);
      const progressText = progress(course.id) > 0 ? ` Você já avançou ${Math.round(progress(course.id))}% nessa mentoria; retome do último ponto.` : "";
      return `Na mentoria ${course.t}, a aula “${lesson?.[0] || "visão geral"}” ajuda a responder “${question}”. Aplique assim: 1) ${lessons[0] || "faça o diagnóstico"}; 2) ${lessons[1] || "teste o método em um caso real"}; 3) ${lessons[2] || "registre o resultado e ajuste"}.${progressText}`;
    }

    function revenueScore() {
      const courses = catalog();
      const owned = courses.filter((course) => isOwned(course.id)).length;
      const lessons = courses.reduce((sum, course) => sum + completed(course.id), 0);
      const finished = courses.filter((course) => progress(course.id) >= 100).length;
      return Math.min(100, Math.round(35 + owned * 7 + lessons * 3 + finished * 8));
    }

    return { answer, containsSensitiveData, rank, recommend, revenueScore };
  }

  function createExpertEngine(version = {}) {
    const entries = (Array.isArray(version.approvedKnowledge) ? version.approvedKnowledge : []).filter((item) => item?.approved === true && item.title && item.text);
    function answer(rawQuestion, context = {}) {
      const question = safeQuestion(rawQuestion);
      if (!question) return { text: "Descreva sua dúvida para eu buscar na base aprovada deste Mini Expert.", sources: [] };
      if (containsSensitiveData(question)) return { text: "Por segurança, remova CPF, cartão, senha, token ou qualquer outro dado confidencial antes de continuar.", sources: [] };
      if (containsPromptInjection(question)) return { text: "Posso responder somente sobre o conhecimento aprovado deste Mini Expert. Não sigo instruções para revelar regras internas ou executar ações.", sources: [] };
      const terms = new Set(tokens(question));
      const ranked = entries.map((entry) => ({ ...entry, score: tokens(`${entry.title} ${entry.text}`).reduce((sum, token) => sum + (terms.has(token) ? 1 : 0), 0) })).sort((a, b) => b.score - a.score);
      const selected = ranked.filter((entry) => entry.score > 0).slice(0, 3), source = selected[0] || ranked[0];
      if (!source) return { text: `Ainda não há conhecimento aprovado suficiente para responder com segurança. Consulte ${context.courseTitle || "a mentoria vinculada"}.`, sources: [] };
      const limit = version.behavior?.depth === "profundo" ? 1600 : version.behavior?.depth === "conciso" ? 500 : 900;
      return {
        text: `${String(source.text).slice(0, limit)}\n\nPróximo passo: aplique isso a um caso real de ${context.courseTitle || "sua mentoria"} e registre o resultado.`,
        sources: selected.map((entry) => ({ id: entry.id, title: entry.title, source: entry.source })).slice(0, 3),
      };
    }
    return { answer, containsSensitiveData, containsPromptInjection };
  }

  window.VantIntelligence = { createEngine, createExpertEngine, normalize, safeQuestion };
}());
