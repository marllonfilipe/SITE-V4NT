import { Reveal } from "./Reveal";

const capabilities = [
  ["01", "Inteligência de Receita", "Interpreta dados comerciais, evidencia gargalos e organiza recomendações para priorizar oportunidades."],
  ["02", "Agentes de IA", "Apoiam pesquisa, qualificação, preparação de reuniões e acompanhamentos a partir do contexto da operação."],
  ["03", "Motor de Automação", "Conecta processos e ferramentas para transformar decisões em tarefas, notificações e fluxos operacionais."],
];

export function PlatformHomeSection() {
  return <section id="platform-apresentacao" className="section-dark section-pad platform-section">
    <div className="container">
      <Reveal className="section-heading centered platform-heading">
        <span className="kicker">VANT PLATFORM</span>
        <h2>Inteligência comercial que transforma dados em decisões e decisões em <span>execução.</span></h2>
        <p>A VANT implementa inteligência e automação na operação comercial e prepara o time para usar essas ferramentas no trabalho diário. A VANT Academy amplia as competências de líderes e equipes para sustentar o processo com autonomia.</p>
      </Reveal>

      <Reveal className="platform-interface">
        <div className="platform-interface-bar"><span /><span /><span /><strong>VANT PLATFORM</strong><small>INTERFACE DEMONSTRATIVA</small></div>
        <img src="/images/vant-platform-dashboard.jpg" alt="Painel da VANT Platform com visão de operação comercial, funil comercial e recomendações de inteligência artificial" loading="lazy" decoding="async" />
      </Reveal>

      <div className="platform-capabilities">
        {capabilities.map(([number, title, description]) => <Reveal className="platform-capability" key={number}>
          <div className="platform-capability-top"><span>{number}</span><i aria-hidden="true">↗</i></div>
          <h3>{title}</h3>
          <p>{description}</p>
        </Reveal>)}
      </div>

    </div>
  </section>;
}
