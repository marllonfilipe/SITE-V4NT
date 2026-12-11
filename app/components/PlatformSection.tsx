import { Reveal } from "./Reveal";
import { PlatformModuleDemo } from "./PlatformModuleDemo";

const modules = [
  {
    "title": "CRM e funil comercial",
    "headline": "Nenhuma oportunidade sem acompanhamento.",
    "description": "Centralize empresas, contatos, negociações, responsáveis e histórico em um único ambiente.",
    "features": [
      "Funil comercial visual.",
      "Histórico de interações.",
      "Etapas e responsáveis.",
      "Classificação e prioridade de oportunidades.",
      "Alertas para oportunidades sem movimentação."
    ],
    "demo": "funil comercial com oportunidades por etapa, responsável, valor e alerta de negociação parada.",
    "demoKind": "pipeline" as const
  },
  {
    "title": "Central de relacionamento pelo WhatsApp",
    "headline": "Todas as conversas comerciais em um só lugar.",
    "description": "Centralize o relacionamento com leads e clientes, acompanhe o histórico e use IA para resumir conversas e identificar próximos passos.",
    "features": [
      "Caixa de entrada de relacionamento.",
      "Histórico de conversas.",
      "Resumos de IA.",
      "Identificação de assuntos e oportunidades.",
      "Próximas ações e acompanhamento."
    ],
    "demo": "caixa de entrada com conversas, resumo gerado por IA e sugestão de acompanhamento.",
    "demoKind": "inbox" as const
  },
  {
    "title": "Inteligência de oportunidades",
    "headline": "Encontre quem tem potencial antes de gastar tempo prospectando.",
    "description": "Pesquise empresas, identifique decisores e priorize contatos com maior aderência ao seu perfil de cliente ideal.",
    "features": [
      "Pesquisa de empresas.",
      "Mapeamento de decisores.",
      "Análise de aderência ao ICP.",
      "Qualificação e classificação.",
      "Preparação de abordagens."
    ],
    "demo": "lista de empresas com nível de aderência, decisores identificados e prioridade de abordagem.",
    "demoKind": "leads" as const
  },
  {
    "title": "Agentes de IA",
    "headline": "Agentes especializados para executar tarefas comerciais.",
    "description": "Use agentes de IA para pesquisar, qualificar, analisar e preparar ações dentro do contexto da operação.",
    "features": [
      "Pré-vendas com IA: pesquisa e qualificação de oportunidades.",
      "Assistente de vendas: preparação de conversas e acompanhamentos.",
      "Análise de negociações: avaliação de oportunidades e riscos.",
      "Inteligência sobre clientes: leitura de histórico e oportunidades na base."
    ],
    "demo": "painel de agentes com tarefa solicitada, análise produzida e ação recomendada.",
    "demoKind": "agents" as const
  },
  {
    "title": "Inteligência de Receita",
    "headline": "Descubra onde a operação perde oportunidades e o que precisa de atenção.",
    "description": "Analise o desempenho comercial, identifique gargalos e priorize ações com base nos dados da operação.",
    "features": [
      "Análise do pipeline.",
      "Oportunidades paradas.",
      "Desempenho por etapa e vendedor.",
      "Identificação de gargalos.",
      "Recomendações de prioridade."
    ],
    "demo": "painel com indicadores, gargalos identificados e recomendações da IA.",
    "demoKind": "revenue" as const
  },
  {
    "title": "Motor de Automação",
    "headline": "Pare de executar manualmente o que pode acontecer automaticamente.",
    "description": "Conecte gatilhos, condições, tarefas e agentes para automatizar rotinas comerciais.",
    "features": [
      "Distribuição de leads.",
      "Alertas e tarefas automáticas.",
      "Cadências e acompanhamentos.",
      "Atualizações de CRM.",
      "Fluxos com condições e etapas."
    ],
    "demo": "fluxo mostrando um novo lead entrando, sendo classificado, atribuído a um vendedor e gerando uma tarefa de acompanhamento.",
    "demoKind": "automation" as const
  }
];

const operationProblems = [
  ["Leads sem retorno", "contatos interessados ficam esquecidos depois da primeira conversa."],
  ["CRM desatualizado", "vendedores deixam de registrar informações e o gestor perde visibilidade."],
  ["WhatsApp descentralizado", "conversas espalhadas dificultam o acompanhamento da equipe."],
  ["Negociações paradas", "oportunidades esfriam sem alertas ou acompanhamentos no momento certo."],
  ["Trabalho manual", "a equipe perde horas pesquisando, classificando e atualizando informações."],
  ["Gestão sem contexto", "relatórios mostram números, mas não deixam claro o que precisa ser feito."],
];

const audiences = [
  ["Lideranças comerciais", "Para quem precisa enxergar o pipeline, os riscos e as prioridades sem depender de relatórios dispersos."],
  ["Times de vendas", "Para equipes que precisam organizar conversas, acompanhamentos e próximos passos em uma rotina única."],
  ["Operações B2B", "Para empresas com ciclos consultivos, múltiplos decisores e necessidade de contexto em cada oportunidade."],
  ["Empresas em crescimento", "Para operações que já vendem e precisam ganhar controle, capacidade e previsibilidade para escalar."],
];

const plans = [
  { name: "Essencial", label: "ORGANIZAR", description: "Estruture a base da operação e concentre o acompanhamento comercial.", features: ["CRM e funil comercial", "Inteligência de oportunidades", "Painéis essenciais"] },
  { name: "Crescimento", label: "CONECTAR", description: "Conecte relacionamento, execução e automações no dia a dia do time.", features: ["Tudo do Essencial", "Central de relacionamento pelo WhatsApp", "Motor de Automação"], featured: true },
  { name: "Inteligência", label: "EVOLUIR", description: "Transforme os dados da operação em prioridades, análises e ações assistidas.", features: ["Tudo de Crescimento", "Agentes de IA", "Inteligência de Receita"] },
  { name: "Sob medida", label: "PERSONALIZAR", description: "Combine módulos, integrações e regras específicas para sua operação.", features: ["Escopo modular", "Integrações personalizadas", "Implantação assistida"] },
];

const faqs = [
  ["A VANT Platform substitui o CRM que minha empresa já usa?", "Não necessariamente. A plataforma pode centralizar a operação ou se conectar às ferramentas existentes, conforme o cenário e os conectores disponíveis."],
  ["É possível começar por apenas um módulo?", "Sim. A implantação pode ser modular, priorizando o gargalo mais importante e ampliando a operação conforme a necessidade."],
  ["A inteligência artificial executa ações sem supervisão?", "Os níveis de automação e supervisão são definidos na configuração. Ações sensíveis podem exigir revisão e aprovação humana."],
  ["Quanto tempo leva para implantar?", "O prazo depende do escopo, das integrações e da qualidade dos dados existentes. O diagnóstico inicial define uma estimativa realista."],
  ["A plataforma funciona para qualquer empresa?", "Ela foi desenhada principalmente para operações comerciais B2B que já possuem processo de vendas e precisam de mais controle, contexto e capacidade de execução."],
  ["Como é definido o investimento?", "O investimento varia conforme módulos, número de usuários, integrações e nível de implantação. A recomendação é apresentada depois do diagnóstico da operação."],
];

export function PlatformSection({ hidden = false }: { hidden?: boolean }) {
  return <section id="platform" hidden={hidden} className="section-dark section-pad platform-section platform-area">
    <div className="container">
      <Reveal className="section-heading centered platform-heading">
        <span className="kicker">VANT PLATFORM</span>
        <h2>Pare de perder leads entre planilhas, CRM e <span>WhatsApp.</span></h2>
        <p>Líderes e equipes precisam saber quem abordar, qual oportunidade priorizar e o que fazer em seguida.</p>
        <p>A VANT implementa a Platform de acordo com o processo da empresa, conecta CRM, WhatsApp, inteligência artificial e automações e orienta a equipe para operar os fluxos com contexto e controle.</p>
        <p><strong>Conversas centralizadas. Resumos com IA. Oportunidades sob controle.</strong></p>
        <div className="button-row"><a className="button" href="#platform-modulos">Conhecer a plataforma</a><a className="button button-ghost" href="#platform-demo">Ver demonstração</a></div>
        <p><small>CRM + Central de relacionamento pelo WhatsApp + Inteligência de Receita + Agentes de IA + Motor de Automação.</small></p>
      </Reveal>

      <nav className="platform-navigation" aria-label="Seções da VANT Platform">
        <a className="button button-small button-ghost" href="#platform">Visão geral</a>
        <a className="button button-small button-ghost" href="#platform-problema">Problemas que resolve</a>
        <a className="button button-small button-ghost" href="#platform-demo">IA da VANT em ação</a>
        <a className="button button-small button-ghost" href="#platform-modulos">Módulos</a>
        <a className="button button-small button-ghost" href="#platform-execucao">Da informação à execução</a>
        <a className="button button-small button-ghost" href="#platform-integracoes">Integrações</a>
        <a className="button button-small button-ghost" href="#platform-publico">Para quem é</a>
        <a className="button button-small button-ghost" href="#platform-planos">Planos</a>
        <a className="button button-small button-ghost" href="#platform-faq">Perguntas frequentes</a>
      </nav>

      <section id="platform-problema" aria-labelledby="platform-problema-titulo">
        <Reveal className="section-heading centered platform-heading">
          <h3 id="platform-problema-titulo">Quantas oportunidades sua empresa perde porque ninguém acompanha o próximo passo?</h3>
          <p>O problema não é falta de ferramentas. É quando cada informação fica em um lugar e nenhuma delas se transforma em ação.</p>
        </Reveal>
        <ul className="platform-capabilities platform-problems">
          {operationProblems.map(([title, description]) => (
            <li className="platform-capability" key={title}>
              <p><strong>{title}:</strong> {description}</p>
            </li>
          ))}
        </ul>
        <Reveal className="section-heading centered platform-heading">
          <p><strong>A VANT organiza os dados e implementa os próximos passos dentro da rotina da equipe.</strong></p>
        </Reveal>
      </section>

      <section id="platform-demo" aria-labelledby="platform-demo-titulo">
        <Reveal className="section-heading centered platform-heading">
          <span className="kicker">IA da VANT EM AÇÃO</span>
          <h3 id="platform-demo-titulo">Peça o resultado. Receba o trabalho estruturado.</h3>
          <p>A VANT configura a IA para apoiar a pesquisa e a análise comercial; a equipe revisa as recomendações e executa os próximos passos.</p>
        </Reveal>
        <Reveal className="platform-capability">
          <p><strong>Exemplo de solicitação:</strong></p>
          <blockquote>“Encontre indústrias de médio porte com potencial para contratar nossa solução e identifique os principais decisores comerciais.”</blockquote>
          <p><strong>Exemplo ilustrativo de entrega da IA:</strong></p>
          <h4>Pesquisa concluída</h4>
          <ul>
            <li>42 empresas identificadas dentro dos critérios definidos.</li>
            <li>31 decisores comerciais mapeados.</li>
            <li>10 empresas priorizadas por aderência ao perfil ideal.</li>
            <li>Informações comerciais organizadas para análise.</li>
            <li>Mensagens iniciais de abordagem preparadas para as 10 empresas prioritárias.</li>
          </ul>
          <p><strong>Próxima ação sugerida:</strong> iniciar contato com as empresas de maior aderência e acompanhar as respostas pelo CRM.</p>
          <p><small>Demonstração ilustrativa. Quantidades e resultados apresentados não representam dados de clientes ou resultados reais.</small></p>
          <div className="button-row"><a className="button button-ghost" href="#platform-modulos">Ver como a IA da VANT funciona</a></div>
        </Reveal>
        <Reveal className="platform-interface">
          <div className="platform-interface-bar"><span /><span /><span /><strong>VANT PLATFORM</strong><small>INTERFACE DEMONSTRATIVA</small></div>
          <img src="/images/vant-platform-dashboard.jpg" alt="Painel da VANT Platform com visão de operação comercial, pipeline e recomendações de inteligência artificial" loading="lazy" decoding="async" />
        </Reveal>
      </section>

      <section id="platform-modulos" aria-labelledby="platform-modulos-titulo">
        <Reveal className="section-heading centered platform-heading">
          <h3 id="platform-modulos-titulo">Tudo conectado. Cada módulo resolve uma parte da operação.</h3>
          <p>A VANT configura os módulos para o processo da empresa e prepara o time para usá-los no trabalho diário.</p>
        </Reveal>
        <div className="platform-capabilities">
          {modules.map(({ title, headline, description, features, demo, demoKind }, index) => (
            <Reveal className="platform-module" key={title}>
              <div className="platform-module-copy">
                <span className="platform-module-index">MÓDULO 0{index + 1}</span>
                <h4>{title}</h4>
                <p><strong>{headline}</strong></p>
                <p>{description}</p>
                <ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul>
                <p className="platform-demo-caption"><strong>Exemplo ilustrativo:</strong> {demo}</p>
              </div>
              <PlatformModuleDemo kind={demoKind} />
            </Reveal>
          ))}
        </div>
      </section>

      <section id="platform-execucao" aria-labelledby="platform-execucao-titulo">
        <Reveal className="platform-close">
          <h3 id="platform-execucao-titulo">A inteligência não termina em um relatório. Ela gera o próximo passo.</h3>
          <p>A VANT conecta o ciclo comercial em uma única jornada:</p>
          <ol>
            {["Identificar", "Qualificar", "Priorizar", "Executar", "Acompanhar", "Evoluir"].map(step => <li key={step}>{step}</li>)}
          </ol>
          <p>Na implementação, uma oportunidade pode ser qualificada com apoio da IA, registrada no CRM, direcionada à pessoa responsável e acompanhada por alertas e automações.</p>
          <p>O gestor acompanha o que está acontecendo. O time sabe o que fazer. A operação evolui com mais contexto.</p>
          <p><strong>A plataforma organiza o fluxo. A equipe, capacitada pela implementação e pela VANT Academy, usa o contexto para executar e melhorar o processo.</strong></p>
        </Reveal>
      </section>

      <section id="platform-integracoes" aria-labelledby="platform-integracoes-titulo">
        <Reveal className="platform-close">
          <h3 id="platform-integracoes-titulo">Sua operação não precisa começar do zero.</h3>
          <p>A VANT Platform foi pensada para se conectar às ferramentas e aos processos que sua empresa já utiliza.</p>
          <ul>
            <li>WhatsApp e canais de relacionamento.</li>
            <li>E-mail e comunicação comercial.</li>
            <li>Ferramentas de produtividade.</li>
            <li>Sistemas de CRM e gestão.</li>
            <li>APIs e webhooks para integrações personalizadas.</li>
          </ul>
          <p>A disponibilidade de cada integração depende dos conectores e da configuração contratada.</p>
          <p><strong>Uma plataforma para centralizar o contexto comercial e reduzir a fragmentação entre ferramentas.</strong></p>
        </Reveal>
      </section>

      <section id="platform-publico" className="platform-subsection" aria-labelledby="platform-publico-titulo">
        <Reveal className="section-heading centered platform-heading">
          <span className="kicker">PARA QUEM É</span>
          <h3 id="platform-publico-titulo">Para operações que precisam transformar mais informação em <span>execução.</span></h3>
          <p>A VANT Platform foi criada para empresas B2B que já possuem uma operação comercial e querem ganhar controle, contexto e capacidade de crescimento.</p>
        </Reveal>
        <div className="platform-audience-grid">
          {audiences.map(([title, description], index) => <Reveal className="platform-audience-card" key={title}><span>0{index + 1}</span><h4>{title}</h4><p>{description}</p></Reveal>)}
        </div>
        <Reveal className="platform-fit-note"><strong>Faz mais sentido quando</strong><span>há volume de oportunidades, mais de uma pessoa envolvida nas vendas e informações espalhadas entre ferramentas.</span></Reveal>
      </section>

      <section id="platform-planos" className="platform-subsection" aria-labelledby="platform-planos-titulo">
        <Reveal className="section-heading centered platform-heading">
          <span className="kicker">PLANOS E INVESTIMENTO</span>
          <h3 id="platform-planos-titulo">Comece pelo que mais limita sua operação hoje.</h3>
          <p>A VANT recomenda e implementa os módulos conforme as prioridades da empresa, as ferramentas existentes e a rotina que a equipe precisa operar.</p>
        </Reveal>
        <div className="platform-plans-grid">
          {plans.map(plan => <Reveal className={`platform-plan ${plan.featured ? "is-featured" : ""}`} key={plan.name}>
            <span>{plan.label}</span><h4>{plan.name}</h4><p>{plan.description}</p>
            <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
            <a href="#diagnostico">Solicitar diagnóstico <span aria-hidden="true">→</span></a>
          </Reveal>)}
        </div>
        <Reveal className="platform-investment-note"><span>INVESTIMENTO SOB DIAGNÓSTICO</span><p>O valor é definido conforme módulos, usuários, integrações e nível de implantação. Você recebe uma recomendação de escopo antes de contratar.</p></Reveal>
      </section>

      <section id="platform-faq" className="platform-subsection" aria-labelledby="platform-faq-titulo">
        <Reveal className="section-heading centered platform-heading"><span className="kicker">Perguntas frequentes E PRÓXIMO PASSO</span><h3 id="platform-faq-titulo">Antes de conectar sua operação, esclareça o essencial.</h3></Reveal>
        <div className="platform-faq-list">
          {faqs.map(([question, answer], index) => <details key={question}><summary><span>0{index + 1}</span>{question}<i aria-hidden="true">+</i></summary><p>{answer}</p></details>)}
        </div>
        <Reveal className="platform-final-cta">
          <span className="kicker">VANT PLATFORM</span><h3>Descubra quais módulos fazem sentido para sua operação.</h3><p>Comece com um diagnóstico dos gargalos, das ferramentas atuais e das prioridades comerciais.</p>
          <div className="button-row"><a className="button" href="#diagnostico">Diagnosticar minha operação <span className="arrow" aria-hidden="true">→︎</span></a><a className="button button-ghost" href="#platform-demo">Rever demonstração</a></div>
        </Reveal>
      </section>

    </div>
  </section>;
}
