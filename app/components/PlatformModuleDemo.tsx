type DemoKind = "pipeline" | "inbox" | "leads" | "agents" | "revenue" | "automation";

export function PlatformModuleDemo({ kind }: { kind: DemoKind }) {
  if (kind === "pipeline") {
    return <div className="module-demo module-demo-pipeline" aria-label="Demonstração ilustrativa de funil comercial">
      <div className="demo-toolbar"><span>Funil comercial</span><small>R$ 428 mil em aberto</small></div>
      <div className="demo-pipeline-grid">
        <div className="demo-pipeline-column"><span>QUALIFICAÇÃO <b>3</b></span><article><strong>Atlas Tecnologia</strong><small>R$ 32 mil · Júlia</small></article><article><strong>Grupo Norte</strong><small>R$ 18 mil · Caio</small></article></div>
        <div className="demo-pipeline-column is-active"><span>PROPOSTA <b>2</b></span><article><strong>Indústria Orion</strong><small>R$ 76 mil · Marina</small><em>2 dias sem ação</em></article><article><strong>Logcom</strong><small>R$ 41 mil · Júlia</small></article></div>
        <div className="demo-pipeline-column"><span>NEGOCIAÇÃO <b>2</b></span><article><strong>Vértice B2B</strong><small>R$ 94 mil · Caio</small></article></div>
      </div>
    </div>;
  }

  if (kind === "inbox") {
    return <div className="module-demo module-demo-inbox" aria-label="Demonstração ilustrativa da caixa de relacionamento no WhatsApp">
      <div className="demo-inbox-list">
        <span>CONVERSAS</span>
        <article className="is-active"><i>AM</i><div><strong>Ana Martins</strong><small>Podemos avançar com a proposta?</small></div><time>09:42</time></article>
        <article><i>RL</i><div><strong>Rafael Lima</strong><small>Obrigado pela apresentação.</small></div><time>08:15</time></article>
        <article><i>BC</i><div><strong>Bruno Costa</strong><small>Vou validar com o financeiro.</small></div><time>ONTEM</time></article>
      </div>
      <div className="demo-inbox-detail">
        <div className="demo-contact"><div><strong>Ana Martins</strong><small>Diretora comercial · Atlas</small></div><span>OPORTUNIDADE ATIVA</span></div>
        <div className="demo-ai-summary"><span>RESUMO DA IA</span><p>A cliente validou o escopo e pediu o próximo passo para avançar com a proposta.</p><strong>Próxima ação: enviar condições e agendar validação final.</strong></div>
      </div>
    </div>;
  }

  if (kind === "leads") {
    return <div className="module-demo module-demo-leads" aria-label="Demonstração ilustrativa de inteligência de oportunidades">
      <div className="demo-toolbar"><span>Empresas priorizadas</span><small>ICP: Indústrias · 100–500 funcionários</small></div>
      <div className="demo-lead-head"><span>EMPRESA</span><span>ADERÊNCIA</span><span>DECISOR</span><span>PRIORIDADE</span></div>
      {[
        ["Orion Equipamentos", "94%", "Carla Mendes · CRO", "ALTA"],
        ["Atlas Industrial", "87%", "Pedro Alves · Diretor", "ALTA"],
        ["Norte Máquinas", "76%", "Marina Lopes · Head", "MÉDIA"],
      ].map(([company, score, decisionMaker, priority]) => <div className="demo-lead-row" key={company}><strong>{company}</strong><span><i style={{ width: score }} />{score}</span><small>{decisionMaker}</small><em>{priority}</em></div>)}
    </div>;
  }

  if (kind === "agents") {
    return <div className="module-demo module-demo-agents" aria-label="Demonstração ilustrativa do painel de agentes de inteligência artificial">
      <div className="demo-agent-rail">
        <span>AGENTES</span>
        <button className="is-active" type="button"><i>01</i><span><strong>Pré-vendas com IA</strong><small>Pesquisa e qualificação</small></span></button>
        <button type="button"><i>02</i><span><strong>Assistente de vendas</strong><small>Conversas e acompanhamentos</small></span></button>
        <button type="button"><i>03</i><span><strong>Análise de negociações</strong><small>Riscos e oportunidades</small></span></button>
      </div>
      <div className="demo-agent-workspace">
        <span>TAREFA EM EXECUÇÃO</span><h5>Priorize as contas com maior potencial para esta semana.</h5>
        <div className="demo-agent-progress"><i /><i /><i /><i /></div>
        <ul><li><strong>10 contas</strong> selecionadas pelo perfil ideal</li><li><strong>7 decisores</strong> confirmados para abordagem</li><li><strong>3 riscos</strong> identificados antes do contato</li></ul>
        <div className="demo-recommendation"><span>AÇÃO RECOMENDADA</span><strong>Iniciar pelas contas Orion, Atlas e Vértice.</strong></div>
      </div>
    </div>;
  }

  if (kind === "revenue") {
    return <div className="module-demo module-demo-revenue" aria-label="Demonstração ilustrativa de inteligência de receita">
      <div className="demo-metrics"><article><span>FUNIL COMERCIAL</span><strong>R$ 428 mil</strong><small>+12% no período</small></article><article><span>CONVERSÃO</span><strong>24,8%</strong><small>+3,2 pontos</small></article><article><span>CICLO MÉDIO</span><strong>31 dias</strong><small>−4 dias</small></article></div>
      <div className="demo-revenue-main">
        <div className="demo-chart"><span>RECEITA POR SEMANA</span><div>{[42, 58, 48, 71, 63, 86, 76, 94].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div><small>SEM 1 <b>SEM 8</b></small></div>
        <div className="demo-insight"><span>LEITURA DA IA</span><strong>O maior gargalo está entre proposta e negociação.</strong><p>R$ 117 mil estão há mais de sete dias sem atividade.</p><em>Revisar 6 oportunidades hoje →</em></div>
      </div>
    </div>;
  }

  return <div className="module-demo module-demo-automation" aria-label="Demonstração ilustrativa de um fluxo de automação comercial">
    <div className="demo-toolbar"><span>Fluxo: nova oportunidade qualificada</span><small>ATIVO · versão 04</small></div>
    <div className="demo-flow">
      <article><i>01</i><span><small>GATILHO</small><strong>Nova oportunidade recebida</strong></span></article><b>→</b>
      <article><i>02</i><span><small>IA</small><strong>Classificar aderência</strong></span></article><b>→</b>
      <article><i>03</i><span><small>CONDIÇÃO</small><strong>Indicador maior que 80</strong></span></article><b>→</b>
      <article><i>04</i><span><small>AÇÃO</small><strong>Atribuir e criar tarefa</strong></span></article>
    </div>
    <div className="demo-flow-result"><span>ÚLTIMA EXECUÇÃO</span><strong>Oportunidade classificada e atribuída a Marina</strong><small>há 2 minutos · 4 etapas concluídas</small></div>
  </div>;
}
