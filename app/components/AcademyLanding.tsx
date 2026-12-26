import { academyEntry } from "../academy/paths";
import { Reveal } from "./Reveal";

const benefits = [
  "Posicionamento estratégico",
  "Construção de autoridade",
  "Mapeamento de empresas e decisores",
  "Prospecção B2B",
  "Conversas e conversão",
  "Inteligência Artificial aplicada",
];

const categories = [
  ["Vendas e Desenvolvimento Comercial", "Prospecção, negociação e conversão.", "03_Vendas_e_Desenvolvimento_Comercial.webp"],
  ["LinkedIn e Prospecção B2B", "Posicionamento e geração de oportunidades.", "04_LinkedIn_e_Prospeccao_B2B.webp"],
  ["IA para Vendas e Marketing", "IA aplicada à rotina comercial e de marketing.", "05_Inteligencia_Artificial_Aplicada.webp"],
  ["Gestão Comercial e Processos", "Métodos para organizar a operação comercial.", "06_Gestao_e_Processos.webp"],
];

const academyPlans = [
  {
    name: "Essential",
    price: "229",
    description: "Para profissionais e empresas que desejam desenvolver os fundamentos comerciais.",
    features: ["Biblioteca de cursos comerciais", "Trilhas de aprendizagem", "Cursos de vendas, prospecção e negociação", "Certificados de conclusão", "Acompanhamento individual de progresso", "Acesso a novos cursos 30 dias após o lançamento"],
  },
  {
    name: "Professional",
    price: "329",
    description: "Para quem deseja desenvolver a capacidade de execução comercial.",
    badge: "RECOMENDADO",
    features: ["Tudo do Essential", "Trilhas por função comercial", "Formação em prospecção B2B e Social Selling", "Gestão de pipeline e funil de vendas", "Copywriting e abordagem comercial", "Avaliações e desafios práticos", "Relatórios de aprendizagem, quando aplicável à conta", "Mentor IA generalista da VANT", "Download dos PDFs dos cursos", "Acesso a novos cursos 15 dias após o lançamento"],
  },
  {
    name: "Corporate",
    price: "449",
    description: "Para profissionais e organizações que desejam aprofundar a gestão e estruturação comercial.",
    features: ["Tudo do Professional", "Formação de gestores e líderes comerciais", "Estratégia de aquisição e crescimento", "Gestão de indicadores e KPIs", "Desenvolvimento de processos comerciais", "Trilhas por cargo e departamento", "Conteúdos internos da empresa, conforme disponibilidade do recurso", "Relatórios consolidados para contas com múltiplos usuários", "Acesso a 1 Mini Expert vinculado a um curso escolhido", "Solicitação ou agendamento de horário específico com mentor, fora do chat, para tirar dúvidas", "Acesso a novos cursos no lançamento"],
  },
  {
    name: "Elite",
    price: "699",
    description: "Para combinar capacitação comercial, acompanhamento especializado e acesso à biblioteca Business English, com termos, expressões e conceitos em inglês aplicados a vendas, marketing, gestão, tecnologia e negócios.",
    badge: "PREMIUM",
    premium: true,
    features: ["Tudo do Corporate", "Business English: biblioteca de termos, expressões e conceitos em inglês aplicados a vendas, marketing, gestão, tecnologia e negócios", "Chat com mentor ao vivo disponível 24/7", "Acesso à VANT Platform, plataforma de gestão comercial da VANT", "Download dos PDFs e dos cursos para assistir offline", "Acesso aos Mini Experts de cursos selecionados", "Utilização ampliada do Mentor IA", "Mentoria coletiva ao vivo mensal", "Especialistas convidados em vendas e Growth", "Orientação para implementação comercial", "Plano de desenvolvimento", "Acompanhamento da evolução e aplicação dos conhecimentos"],
  },
];

const miniExpertCards = [
  ["01", "Relacionados às formações", "Esclareça dúvidas, aprofunde conceitos e receba exemplos ligados ao conteúdo de cada curso."],
  ["02", "Apoio à aplicação", "Pratique abordagens, simule situações comerciais e desenvolva exercícios com orientação especializada."],
  ["03", "Contratação independente", "Aplique o conhecimento em desafios comerciais e contrate especialistas separados da assinatura da Academy."],
];

const miniExpertPlans = [
  {
    name: "Start",
    price: "297",
    description: "Para quem deseja adicionar acompanhamento inteligente a um curso.",
    features: ["1 Mini Expert vinculado a um curso", "Especialista treinado no conteúdo da formação", "Atendimento ao aluno ou aos usuários autorizados", "Dúvidas e explicações aprofundadas", "Exemplos de aplicação comercial", "Orientação sobre exercícios e atividades", "Histórico de conversas", "Limite mensal de utilização"],
  },
  {
    name: "Pro",
    price: "497",
    description: "Para quem deseja aprofundar diferentes competências comerciais.",
    badge: "RECOMENDADO",
    features: ["Até 3 Mini Experts de cursos diferentes", "Especialistas em diferentes conhecimentos comerciais", "Orientação individualizada aos usuários", "Simulações de prospecção e negociação", "Exercícios e desafios complementares", "Apoio à aplicação das metodologias", "Histórico de aprendizagem e interações"],
  },
  {
    name: "Business",
    price: "897",
    description: "Para profissionais e empresas que desejam ampliar o acompanhamento inteligente, incluindo um Mini Expert de Business English para aprender inglês aplicado a vendas, marketing, gestão, tecnologia e negócios.",
    features: ["Até 7 Mini Experts de cursos diferentes", "Especialistas vinculados às respectivas formações", "Acesso compartilhado entre usuários autorizados", "Simulações comerciais avançadas", "Exercícios e atividades personalizadas", "Aprofundamento das metodologias ensinadas", "Relatórios de utilização por especialista, quando disponíveis", "Gestão centralizada dos especialistas contratados", "Acesso a 1 Mini Expert de Business English para aprender termos, expressões e conceitos em inglês aplicados a vendas, marketing, gestão, tecnologia e negócios"],
  },
];

const learningSteps = [
  ["01", "Aprenda", "Acesse cursos, treinamentos e trilhas comerciais da VANT Academy."],
  ["02", "Esclareça", "Utilize o Mentor IA para esclarecer dúvidas e receber orientação geral sobre desenvolvimento comercial."],
  ["03", "Aprofunde", "Escolha Mini Experts vinculados aos cursos para aprofundar conceitos e praticar metodologias específicas."],
  ["04", "Aplique", "Transforme o conhecimento em novas competências, abordagens e práticas na sua rotina profissional ou na operação comercial da sua equipe."],
];

const approach = [
  ["01", "Entender", "Reconhecer os desafios e prioridades da operação da empresa."],
  ["02", "Estruturar", "Definir como o método se aplica ao processo e às responsabilidades do time."],
  ["03", "Executar", "Praticar as novas rotinas no trabalho comercial da equipe."],
  ["04", "Evoluir", "Consolidar competências para manter e aprimorar a operação."],
];

const testimonialExamples = [
  ["Prospecção B2B", "Nos exercícios, ficou mais claro quem eu precisava abordar e como começar uma conversa sem depender de um roteiro pronto."],
  ["Gestão comercial", "A mentoria me ajudou a organizar os próximos passos do funil e a definir o que acompanhar na rotina do time."],
  ["IA aplicada", "Saí com ideias de como usar IA para pesquisar empresas e preparar reuniões, sem perder o contexto de cada oportunidade."],
];

function AcademyImage({ file, priority = false }: { file: string; priority?: boolean }) {
  return <img className="academy-scene-image" src={`/images/academy/${file}.webp`} alt="" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />;
}

export function AcademyLanding({ standalone = false }: { standalone?: boolean }) {
  return <div className={standalone ? "academy-page" : "academy-page academy-page-embedded"}>
      <section id="academy-inicio" className="academy-scene academy-hero section-dark">
        <AcademyImage file="01_Hero_VANT_Academy" priority={standalone} />
        <div className="grid-overlay" aria-hidden="true" />
        <div className="container academy-scene-content">
          <div className="academy-copy">
            <span className="eyebrow"><i /> VANT ACADEMY</span>
            <h1>Desenvolva as competências que impulsionam sua <em>evolução comercial.</em></h1>
            <p>A VANT Academy é uma plataforma de desenvolvimento comercial para profissionais e empresas, que conecta cursos, trilhas de aprendizagem e inteligência artificial para transformar conhecimento em competências práticas.</p>
            <div className="academy-actions">
              <a className="button" href="#academy-catalog">Ver capacitações para a equipe <span className="arrow" aria-hidden="true">→︎</span></a>
              <a className="button button-ghost" href={academyEntry}>Entrar na Academy</a>
            </div>
          </div>
        </div>
      </section>

      <section id="academy-mentoring" className="academy-scene academy-feature section-light">
        <AcademyImage file="02_LinkedIn_Revenue_Mentoring" />
        <div className="container academy-scene-content">
          <div className="academy-copy">
            <span className="kicker dark">MENTORIA GRAVADA</span>
            <h2>Prepare a equipe para usar o LinkedIn como <span>canal comercial.</span></h2>
            <p>Desenvolva sua atuação profissional ou prepare equipes de vendas e marketing para posicionar empresas, mapear decisores e conduzir conversas B2B com método.</p>
            <ul id="academy-benefits" className="academy-benefits">{benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
          <div className="academy-actions"><a className="button" href="#academy-catalog">Capacitar minha equipe <span className="arrow" aria-hidden="true">→︎</span></a><a className="academy-text-link" href="#academy-benefits">Ver competências trabalhadas <span aria-hidden="true">→︎</span></a></div>
          </div>
        </div>
      </section>

      <section id="academy-categorias" className="section-dark section-pad academy-categories">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker">VENDAS E MARKETING</span><h2>Desenvolva as competências que sua operação comercial <span>precisa.</span></h2><p>Conteúdo prático para profissionais que desejam desenvolver habilidades comerciais e empresas que buscam preparar suas equipes para aplicar processos, tecnologia e inteligência artificial no crescimento dos negócios.</p></Reveal>
          <div className="academy-category-grid">{categories.map(([title, text, image]) => <article className="academy-category-card" key={title}><img src={`/images/academy/${image}`} alt="" loading="lazy" decoding="async" /><div><h3>{title}</h3><p>{text}</p><a href="#academy-catalog">Explorar conteúdos <span aria-hidden="true">→︎</span></a></div></article>)}</div>
        </div>
      </section>

      <section id="academy-planos" className="section-light section-pad academy-plans">
        <div className="container">
          <Reveal className="section-heading academy-heading academy-plan-heading"><span className="kicker dark">DESENVOLVIMENTO COMERCIAL</span><h2>Conhecimento, inteligência e desenvolvimento para sua <span>evolução comercial.</span></h2><p>A VANT Academy conecta conhecimento, inteligência artificial e desenvolvimento para profissionais que desejam evoluir na carreira e empresas que buscam desenvolver suas equipes comerciais e de marketing.</p><p>Cursos, trilhas de aprendizagem e o Mentor IA da VANT apoiam o desenvolvimento de competências práticas em vendas, marketing, prospecção, negociação, aquisição e gestão comercial.</p></Reveal>
          <div className="academy-plan-grid">{academyPlans.map(plan => <article className={`academy-plan-card${plan.badge === "RECOMENDADO" ? " is-featured" : ""}${plan.premium ? " is-premium" : ""}`} key={plan.name}>{plan.badge && <span className="academy-plan-badge">{plan.badge}</span>}<span className="academy-plan-index">{String(academyPlans.indexOf(plan) + 1).padStart(2, "0")}</span><h3>{plan.name}</h3><p>{plan.description}</p><div className="academy-plan-price"><small>R$</small><strong>{plan.price}</strong><span>/ usuário/mês</span></div><ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul><a className="button" href={`${academyEntry}#assinaturas`}>Escolher {plan.name}</a></article>)}</div>
          <p className="academy-plan-note">Assinatura por usuário, com condições especiais para empresas, equipes e contratações em volume.</p>
        </div>
      </section>

      <section id="academy-mini-experts" className="section-light section-pad academy-mini-intro">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker dark">VANT MINI EXPERTS</span><h2>Cada curso pode contar com seu próprio <span>especialista inteligente.</span></h2><p>Os Mini Experts ampliam a experiência de aprendizagem da VANT Academy. Cada especialista é desenvolvido a partir do conteúdo e das metodologias de um curso específico, funcionando como um tutor inteligente para quem deseja aprofundar conhecimentos e aplicar o que aprendeu.</p><p>Podem ser contratados individualmente ou por meio de pacotes, independentemente da assinatura da Academy, respeitando as condições de cada plano.</p></Reveal>
          <div className="academy-mini-benefits">{miniExpertCards.map(([number, title, text]) => <article key={number}><span>{number}</span><strong>{title}</strong><p>{text}</p></article>)}</div>
          <p className="academy-mini-note">Especialistas vinculados ao conhecimento dos cursos. <strong>Não são agentes autônomos de operação empresarial.</strong></p>
          <a className="button academy-marketplace-cta" href={`${academyEntry}#mini-experts`}>Explorar Mini Experts</a>
        </div>
      </section>

      <section id="academy-especialistas" className="section-dark section-pad academy-experts">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker">ESPECIALISTAS PARA CADA JORNADA</span><h2>Seu aprendizado ganha uma nova camada de <span>aplicação.</span></h2><p>As formações podem ser ampliadas por especialistas digitais voltados a cada área. Os nomes e associações abaixo são referências de posicionamento; a disponibilidade e o vínculo de cada produto devem corresponder ao catálogo publicado no Marketplace.</p></Reveal>
          <div className="academy-expert-grid"><article className="academy-expert-card"><span>LINKEDIN E PROSPECÇÃO B2B</span><h3>Especialista em crescimento pelo LinkedIn</h3><p>Apoio para desenvolver posicionamento, autoridade, conteúdo e prospecção de oportunidades comerciais.</p><small>Formação relacionada · LinkedIn e Prospecção B2B</small></article><article className="academy-expert-card"><span>VENDAS E DESENVOLVIMENTO</span><h3>Especialista em vendas</h3><p>Apoio em estratégias de prospecção, abordagem, negociação e conversão.</p><small>Formação relacionada · Vendas e Desenvolvimento Comercial</small></article><article className="academy-expert-card"><span>IA PARA VENDAS E MARKETING</span><h3>Especialista em produtividade comercial com IA</h3><p>Apoio para aplicar IA em pesquisa, abordagem, conteúdo, aquisição e rotinas comerciais.</p><small>Formação relacionada · Inteligência Artificial Comercial</small></article><article className="academy-expert-card"><span>GESTÃO COMERCIAL E PROCESSOS</span><h3>Especialista em gestão comercial</h3><p>Apoio à organização do funil, indicadores, processos e planejamento da operação comercial.</p><small>Formação relacionada · Gestão Comercial e Processos</small></article></div>
          <a className="academy-expert-link" href={academyEntry}>Conhecer o catálogo do Marketplace <span aria-hidden="true">→︎</span></a>
        </div>
      </section>

      <section id="academy-planos-mini-experts" className="section-dark section-pad academy-plans academy-mini-plans">
        <div className="container">
          <Reveal className="section-heading academy-heading academy-plan-heading"><span className="kicker">PLANOS VANT MINI EXPERTS</span><h2>Amplie o aprendizado com especialistas para cada <span>competência comercial.</span></h2><p>Escolha quantos especialistas deseja acessar conforme os cursos e conhecimentos comerciais que pretende aprofundar. Disponíveis para profissionais individuais e equipes.</p></Reveal>
          <div className="academy-plan-grid academy-plan-grid-mini">{miniExpertPlans.map(plan => <article className={`academy-plan-card academy-mini-plan-card${plan.badge ? " is-featured" : ""}`} key={plan.name}>{plan.badge && <span className="academy-plan-badge">{plan.badge}</span>}<span className="academy-plan-index">{String(miniExpertPlans.indexOf(plan) + 1).padStart(2, "0")}</span><h3>{plan.name}</h3><p>{plan.description}</p><div className="academy-plan-price"><small>R$</small><strong>{plan.price}</strong><span>/ mês</span></div><ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul><a className="button" href={`${academyEntry}#mini-experts`}>Escolher {plan.name}</a></article>)}</div>
          <p className="academy-plan-note academy-mini-plan-note">Os Mini Experts são comercializados separadamente da assinatura da Academy, exceto pelos acessos incluídos no plano Elite. Cada especialista corresponde a um curso específico. Limites de utilização definidos conforme o plano contratado.</p>
        </div>
      </section>

      <section id="academy-como-funciona" className="section-light section-pad academy-how">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker dark">APRENDIZADO + INTELIGÊNCIA</span><h2>Desenvolva competências. Aprofunde conhecimentos. <span>Aplique na prática.</span></h2><p>Combine a biblioteca comercial da Academy, o Mentor IA geral e especialistas vinculados aos cursos para avançar do aprendizado à aplicação.</p></Reveal>
          <div className="academy-how-grid">{learningSteps.map(([number, title, text]) => <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
          <p className="academy-how-note"><strong>Produtos independentes:</strong> os Mini Experts são comercializados separadamente de cursos e mentorias. A disponibilidade de cada especialista pode ser conferida no VANT Marketplace.</p>
          <a className="button academy-marketplace-cta" href={academyEntry}>Explorar o Marketplace <span className="arrow" aria-hidden="true">→︎</span></a>
        </div>
      </section>

      <section id="academy-catalog" className="section-light section-pad academy-catalog">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker dark">CAPACITAÇÃO COMERCIAL</span><h2>Aprendizado conectado à evolução de <span>profissionais e empresas.</span></h2><p>Mentorias para profissionais que querem evoluir e empresas que desejam desenvolver competências em prospecção, aquisição, negociação, vendas e gestão comercial.</p></Reveal>
          <Reveal className="academy-product-card"><img src="/images/academy/02_LinkedIn_Revenue_Mentoring.webp" alt="Mentoria Comercial no LinkedIn" loading="lazy" decoding="async" /><div className="academy-product-content"><div className="academy-product-top"><span>DISPONÍVEL</span><small>MENTORIA GRAVADA</small></div><h3>Mentoria Comercial no LinkedIn</h3><p>Capacite quem conduz a frente comercial a posicionar a empresa, encontrar decisores e operar prospecção e conversas B2B com método.</p><div className="academy-product-meta"><span>LinkedIn e Prospecção B2B</span><span>Aplicação na rotina comercial</span></div><a className="button" href={`${academyEntry}#mentoria=1`}>Ver conteúdo da mentoria <span className="arrow" aria-hidden="true">→︎</span></a></div></Reveal>
        </div>
      </section>

      <section id="academy-abordagem" className="academy-scene academy-approach section-dark">
        <AcademyImage file="07_Nossa_Abordagem" />
        <div className="container academy-scene-content"><div className="academy-copy"><span className="kicker">APRENDER PARA OPERAR</span><h2>Desenvolva vendas e marketing. <span>Fortaleça a operação comercial.</span></h2><p>O aprendizado ganha valor quando se transforma em competência comercial e rotina de execução.</p></div><div className="academy-steps">{approach.map(([number, title, text]) => <div className="academy-step" key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></div>)}</div></div>
      </section>

      <section id="academy-sobre" className="academy-scene academy-about section-light"><AcademyImage file="08_Sobre_a_VANT_Academy" /><div className="container academy-scene-content"><div className="academy-copy"><span className="kicker dark">SOBRE A VANT ACADEMY</span><h2>Uma plataforma dedicada às competências que movem o <span>crescimento comercial.</span></h2><p>A VANT Academy é uma plataforma de desenvolvimento comercial para profissionais e empresas. Por meio de cursos, trilhas de aprendizagem, inteligência artificial e especialistas vinculados aos conteúdos, ajudamos a desenvolver competências em vendas, marketing, prospecção, negociação, aquisição e gestão comercial.</p></div></div></section>

      <section id="academy-depoimentos" className="section-dark section-pad academy-testimonials">
        <div className="container">
          <div className="section-heading academy-heading">
            <span className="kicker">DEPOIMENTOS</span><h2>O aprendizado <span>na prática.</span></h2>
            <p>Relatos ilustrativos, ainda não coletados de alunos reais.</p>
          </div>
          <div className="academy-testimonial-grid">
            {testimonialExamples.map(([topic, quote]) => <figure className="academy-testimonial" key={topic}>
              <span>EXEMPLO DE DEPOIMENTO</span>
              <blockquote>“{quote}”</blockquote>
              <figcaption>{topic}</figcaption>
            </figure>)}
          </div>
        </div>
      </section>

      <section id="academy-cta" className="academy-scene academy-final section-light"><AcademyImage file="09_CTA_Final" /><div className="container academy-scene-content"><div className="academy-copy"><span className="kicker dark">VANT ACADEMY</span><h2>Desenvolva suas competências comerciais. <span>Prepare-se para crescer.</span></h2><p>Aprenda, aprofunde conhecimentos e transforme conhecimento em prática com cursos, inteligência artificial e especialistas digitais. Para profissionais que querem evoluir. Para empresas que querem desenvolver suas equipes.</p><a className="button" href={academyEntry}>Explorar capacitações <span className="arrow" aria-hidden="true">→︎</span></a></div></div></section>
    </div>;
}
