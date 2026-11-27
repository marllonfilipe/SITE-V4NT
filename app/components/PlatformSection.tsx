import { Reveal } from "./Reveal";

const capabilities = [
  ["01", "Revenue Intelligence", "Interpreta dados comerciais, evidencia gargalos e organiza recomendações para priorizar oportunidades."],
  ["02", "AI Agents", "Apoiam pesquisa, qualificação, preparação de reuniões e follow-ups a partir do contexto da operação."],
  ["03", "Automation Engine", "Conecta processos e ferramentas para transformar decisões em tarefas, notificações e fluxos operacionais."],
];

export function PlatformSection() {
  return <section id="platform" className="section-dark section-pad platform-section">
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

      <div id="platform-demo"><Reveal className="platform-interface">
        <div className="platform-interface-bar"><span /><span /><span /><strong>VANT PLATFORM</strong><small>INTERFACE DEMONSTRATIVA</small></div>
        <img src="/images/vant-platform-dashboard.jpg" alt="Dashboard da VANT Platform com visão de operação comercial, pipeline e recomendações de inteligência artificial" loading="lazy" decoding="async" />
      </Reveal></div>

      <div id="platform-modulos" className="platform-capabilities">
        {capabilities.map(([number, title, description]) => <Reveal className="platform-capability" key={number}>
          <div className="platform-capability-top"><span>{number}</span><i aria-hidden="true">↗</i></div>
          <h3>{title}</h3>
          <p>{description}</p>
        </Reveal>)}
      </div>

      <Reveal className="platform-cta-wrap"><a className="button" href="#diagnostico">Conhecer a VANT Platform <span className="arrow" aria-hidden="true">→︎</span></a></Reveal>
    </div>
  </section>;
}
