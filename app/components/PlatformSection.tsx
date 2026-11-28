import { Reveal } from "./Reveal";

const capabilities = [
  ["01", "Revenue Intelligence", "Interpreta dados comerciais, evidencia gargalos e organiza recomendações para priorizar oportunidades."],
  ["02", "AI Agents", "Apoiam pesquisa, qualificação, preparação de reuniões e follow-ups a partir do contexto da operação."],
  ["03", "Automation Engine", "Conecta processos e ferramentas para transformar decisões em tarefas, notificações e fluxos operacionais."],
];

const operationProblems = [
  ["Leads sem retorno", "contatos interessados ficam esquecidos depois da primeira conversa."],
  ["CRM desatualizado", "vendedores deixam de registrar informações e o gestor perde visibilidade."],
  ["WhatsApp descentralizado", "conversas espalhadas dificultam o acompanhamento da equipe."],
  ["Negociações paradas", "oportunidades esfriam sem alertas ou follow-ups no momento certo."],
  ["Trabalho manual", "a equipe perde horas pesquisando, classificando e atualizando informações."],
  ["Gestão sem contexto", "relatórios mostram números, mas não deixam claro o que precisa ser feito."],
];

export function PlatformSection() {
  return <section id="platform" className="section-dark section-pad platform-section platform-area">
    <div className="container">
      <Reveal className="section-heading centered platform-heading">
        <span className="kicker">VANT PLATFORM</span>
        <h2>Pare de perder leads entre planilhas, CRM e <span>WhatsApp.</span></h2>
        <p>Sua operação comercial precisa saber quem abordar, qual oportunidade priorizar e quando agir.</p>
        <p>A VANT Platform conecta CRM, WhatsApp, inteligência artificial e automações para centralizar conversas, recuperar oportunidades e dar clareza ao próximo passo comercial.</p>
        <p><strong>Conversas centralizadas. Resumos com IA. Oportunidades sob controle.</strong></p>
        <div className="button-row"><a className="button" href="#platform-modulos">Conhecer a plataforma</a><a className="button button-ghost" href="#platform-demo">Ver demonstração</a></div>
        <p><small>CRM + WhatsApp Relationship Inbox + Revenue Intelligence + AI Agents + Automation Engine.</small></p>
      </Reveal>

      <nav className="platform-navigation" aria-label="Seções da VANT Platform">
        <a className="button button-small button-ghost" href="#platform">Visão geral</a>
        <a className="button button-small button-ghost" href="#platform-problema">Problemas que resolve</a>
        <a className="button button-small button-ghost" href="#platform-demo">VANT AI em ação</a>
        <a className="button button-small button-ghost" href="#platform-modulos">Módulos</a>
        <a className="button button-small button-ghost" href="#platform-execucao">Da informação à execução</a>
        <a className="button button-small button-ghost" href="#platform-integracoes">Integrações</a>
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
          <p><strong>A VANT conecta as informações da operação para transformar esses problemas em ações concretas.</strong></p>
        </Reveal>
      </section>

      <section id="platform-demo" aria-labelledby="platform-demo-titulo">
        <Reveal className="section-heading centered platform-heading">
          <span className="kicker">VANT AI EM AÇÃO</span>
          <h3 id="platform-demo-titulo">Peça o resultado. Receba o trabalho estruturado.</h3>
          <p>A VANT AI transforma uma solicitação comercial em pesquisa, análise e próximos passos.</p>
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
          <div className="button-row"><a className="button button-ghost" href="#platform-modulos">Ver como a VANT AI funciona</a></div>
        </Reveal>
        <Reveal className="platform-interface">
          <div className="platform-interface-bar"><span /><span /><span /><strong>VANT PLATFORM</strong><small>INTERFACE DEMONSTRATIVA</small></div>
          <img src="/images/vant-platform-dashboard.jpg" alt="Dashboard da VANT Platform com visão de operação comercial, pipeline e recomendações de inteligência artificial" loading="lazy" decoding="async" />
        </Reveal>
      </section>

      <div id="platform-modulos" className="platform-capabilities">
        {capabilities.map(([number, title, description]) => <Reveal className="platform-capability" key={number}>
          <div className="platform-capability-top"><span>{number}</span><i aria-hidden="true">↗</i></div>
          <h3>{title}</h3>
          <p>{description}</p>
        </Reveal>)}
      </div>

      <section id="platform-execucao" aria-labelledby="platform-execucao-titulo">
        <Reveal className="platform-close">
          <h3 id="platform-execucao-titulo">A inteligência não termina em um relatório. Ela gera o próximo passo.</h3>
          <p>A VANT conecta o ciclo comercial em uma única jornada:</p>
          <ol>
            {["Identificar", "Qualificar", "Priorizar", "Executar", "Acompanhar", "Evoluir"].map(step => <li key={step}>{step}</li>)}
          </ol>
          <p>Uma oportunidade identificada pode ser qualificada pela IA, registrada no CRM, direcionada ao vendedor e acompanhada por alertas e automações.</p>
          <p>O gestor acompanha o que está acontecendo. O time sabe o que fazer. A operação evolui com mais contexto.</p>
          <p><strong>Não é apenas um CRM com inteligência artificial. É uma plataforma que conecta inteligência comercial e execução.</strong></p>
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

      <Reveal className="platform-cta-wrap"><a className="button" href="#diagnostico">Conhecer a VANT Platform <span className="arrow" aria-hidden="true">→︎</span></a></Reveal>
    </div>
  </section>;
}
