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
  ["Inteligência Artificial", "IA aplicada à rotina comercial.", "05_Inteligencia_Artificial_Aplicada.webp"],
  ["Gestão e Processos", "Métodos para organizar a operação.", "06_Gestao_e_Processos.webp"],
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
            <h1>Capacite sua equipe para <em>operar melhor.</em></h1>
            <p>Mentorias e treinamentos práticos para líderes e equipes comerciais. Aplique o aprendizado aos processos da empresa e desenvolva capacidade interna para executar com mais método e autonomia.</p>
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
            <p>Capacite líderes e profissionais para posicionar a empresa, mapear decisores e conduzir conversas B2B com método.</p>
            <ul id="academy-benefits" className="academy-benefits">{benefits.map(benefit => <li key={benefit}>{benefit}</li>)}</ul>
          <div className="academy-actions"><a className="button" href="#academy-catalog">Capacitar minha equipe <span className="arrow" aria-hidden="true">→︎</span></a><a className="academy-text-link" href="#academy-benefits">Ver competências trabalhadas <span aria-hidden="true">→︎</span></a></div>
          </div>
        </div>
      </section>

      <section id="academy-categorias" className="section-dark section-pad academy-categories">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker">CAPACITAÇÃO PARA EMPRESAS</span><h2>Desenvolva as competências que sua operação <span>precisa.</span></h2><p>Conteúdo prático para preparar líderes e equipes a aplicar processos, tecnologia e IA no trabalho comercial.</p></Reveal>
          <div className="academy-category-grid">{categories.map(([title, text, image]) => <article className="academy-category-card" key={title}><img src={`/images/academy/${image}`} alt="" loading="lazy" decoding="async" /><div><h3>{title}</h3><p>{text}</p><a href="#academy-catalog">Explorar conteúdos <span aria-hidden="true">→︎</span></a></div></article>)}</div>
        </div>
      </section>

      <section id="academy-mini-experts" className="section-light section-pad academy-mini-intro">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker dark">VANT MINI EXPERTS</span><h2>Aprenda com método. Conte com inteligência para <span>aplicar.</span></h2><p>Especialistas digitais desenvolvidos para ampliar a experiência dos cursos e treinamentos da VANT Academy. Cada Mini Expert oferece apoio especializado para aprofundar conceitos, desenvolver estratégias e aplicar o conhecimento na prática profissional.</p></Reveal>
          <div className="academy-mini-benefits"><div><span>01</span><strong>Relacionados às formações</strong><p>Conhecimento direcionado às áreas trabalhadas nos cursos e mentorias.</p></div><div><span>02</span><strong>Apoio à aplicação</strong><p>Orientação para transformar o conteúdo aprendido em próximos passos práticos.</p></div><div><span>03</span><strong>Compra independente</strong><p>Produtos digitais que podem ser adquiridos separadamente pelo Marketplace.</p></div></div>
          <a className="button academy-marketplace-cta" href="https://v4nnt.netlify.app/marketplace">Explorar Mini Experts <span className="arrow" aria-hidden="true">→︎</span></a>
        </div>
      </section>

      <section id="academy-especialistas" className="section-dark section-pad academy-experts">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker">ESPECIALISTAS PARA CADA JORNADA</span><h2>Seu aprendizado ganha uma nova camada de <span>aplicação.</span></h2><p>As formações podem ser ampliadas por especialistas digitais voltados a cada área. Os nomes e associações abaixo são referências de posicionamento; a disponibilidade e o vínculo de cada produto devem corresponder ao catálogo publicado no Marketplace.</p></Reveal>
          <div className="academy-expert-grid"><article className="academy-expert-card"><span>LINKEDIN E PROSPECÇÃO B2B</span><h3>Especialista em crescimento pelo LinkedIn</h3><p>Apoio para desenvolver posicionamento, autoridade, conteúdo e prospecção de oportunidades comerciais.</p><small>Formação relacionada · LinkedIn e Prospecção B2B</small></article><article className="academy-expert-card"><span>VENDAS E DESENVOLVIMENTO</span><h3>Especialista em vendas</h3><p>Apoio em estratégias de prospecção, abordagem, negociação e conversão.</p><small>Formação relacionada · Vendas e Desenvolvimento Comercial</small></article><article className="academy-expert-card"><span>INTELIGÊNCIA ARTIFICIAL</span><h3>Especialista em produtividade com IA</h3><p>Apoio para explorar aplicações, estruturar comandos e incorporar IA à rotina profissional.</p><small>Formação relacionada · Inteligência Artificial Aplicada</small></article><article className="academy-expert-card"><span>GESTÃO E PROCESSOS</span><h3>Especialista em gestão empresarial</h3><p>Apoio à organização de processos, planejamento e estruturação de operações.</p><small>Formação relacionada · Gestão e Processos</small></article></div>
          <a className="academy-expert-link" href="https://v4nnt.netlify.app/marketplace">Conhecer o catálogo do Marketplace <span aria-hidden="true">→︎</span></a>
        </div>
      </section>

      <section id="academy-como-funciona" className="section-light section-pad academy-how">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker dark">APRENDIZADO + INTELIGÊNCIA</span><h2>O conhecimento é o ponto de partida. A aplicação é o <span>próximo passo.</span></h2><p>Os cursos desenvolvem conhecimento. Os Mini Experts oferecem apoio especializado para aplicar esse conhecimento em desafios profissionais.</p></Reveal>
          <div className="academy-how-grid"><article><span>01</span><h3>Aprenda</h3><p>Acesse cursos, treinamentos e mentorias da VANT Academy.</p></article><article><span>02</span><h3>Escolha seu especialista</h3><p>Encontre no Marketplace o Mini Expert relacionado à área que deseja aprofundar.</p></article><article><span>03</span><h3>Aplique na prática</h3><p>Use a orientação especializada para desenvolver estratégias e avançar na aplicação do conhecimento.</p></article></div>
          <p className="academy-how-note"><strong>Produtos independentes:</strong> os Mini Experts são comercializados separadamente de cursos e mentorias. A disponibilidade de cada especialista pode ser conferida no VANT Marketplace.</p>
          <a className="button academy-marketplace-cta" href="https://v4nnt.netlify.app/marketplace">Explorar o Marketplace <span className="arrow" aria-hidden="true">→︎</span></a>
        </div>
      </section>

      <section id="academy-catalog" className="section-light section-pad academy-catalog">
        <div className="container"><Reveal className="section-heading academy-heading"><span className="kicker dark">CAPACITAÇÃO COMERCIAL</span><h2>Aprendizado conectado ao trabalho da <span>equipe.</span></h2><p>Mentorias para desenvolver competências que líderes e profissionais podem aplicar na operação da empresa.</p></Reveal>
          <Reveal className="academy-product-card"><img src="/images/academy/02_LinkedIn_Revenue_Mentoring.webp" alt="Mentoria Comercial no LinkedIn" loading="lazy" decoding="async" /><div className="academy-product-content"><div className="academy-product-top"><span>DISPONÍVEL</span><small>MENTORIA GRAVADA</small></div><h3>Mentoria Comercial no LinkedIn</h3><p>Capacite quem conduz a frente comercial a posicionar a empresa, encontrar decisores e operar prospecção e conversas B2B com método.</p><div className="academy-product-meta"><span>LinkedIn e Prospecção B2B</span><span>Aplicação na rotina comercial</span></div><a className="button" href={`${academyEntry}#mentoria=1`}>Ver conteúdo da mentoria <span className="arrow" aria-hidden="true">→︎</span></a></div></Reveal>
        </div>
      </section>

      <section id="academy-abordagem" className="academy-scene academy-approach section-dark">
        <AcademyImage file="07_Nossa_Abordagem" />
        <div className="container academy-scene-content"><div className="academy-copy"><span className="kicker">APRENDER PARA OPERAR</span><h2>Desenvolva a equipe. <span>Fortaleça a operação.</span></h2><p>O aprendizado ganha valor quando se transforma em competência e rotina de trabalho.</p></div><div className="academy-steps">{approach.map(([number, title, text]) => <div className="academy-step" key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></div>)}</div></div>
      </section>

      <section id="academy-sobre" className="academy-scene academy-about section-light"><AcademyImage file="08_Sobre_a_VANT_Academy" /><div className="container academy-scene-content"><div className="academy-copy"><span className="kicker dark">SOBRE A VANT ACADEMY</span><h2>Capacitação ligada ao trabalho real das <span>empresas.</span></h2><p>A VANT Academy desenvolve competências comerciais, digitais e de IA para que líderes e equipes possam aplicar métodos e ferramentas na operação da empresa.</p></div></div></section>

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

      <section id="academy-cta" className="academy-scene academy-final section-light"><AcademyImage file="09_CTA_Final" /><div className="container academy-scene-content"><div className="academy-copy"><span className="kicker dark">VANT ACADEMY</span><h2>Prepare sua equipe para <span>operar melhor.</span></h2><p>Conheça as mentorias e capacitações práticas da VANT Academy.</p><a className="button" href={academyEntry}>Explorar capacitações <span className="arrow" aria-hidden="true">→︎</span></a></div></div></section>
    </div>;
}
