import Link from "next/link";

export function Footer() {
  return <footer className="footer">
    <div className="container footer-main">
      <div className="footer-brand"><img src="/images/vant-logo.webp" alt="VANT" loading="lazy" decoding="async" /><p>Tecnologia para operações comerciais funcionais, mensuráveis e escaláveis.</p></div>
      <div><strong>NAVEGUE</strong><Link href="/#solucoes">Soluções</Link><Link href="/#score">Diagnóstico VANT</Link><Link href="/#metodo">Método</Link><Link href="/#cases">Resultados</Link><Link href="/mentorias">Mentorias</Link></div>
      <div><strong>EMPRESA</strong><Link href="/#sobre">Sobre</Link><a href="https://linkedin.com" target="_blank" rel="noreferrer">LinkedIn</a><a href="mailto:contato@v4nt.com.br">Contato</a></div>
    </div>
    <div className="container footer-bottom"><span>© 2026 VANT. Todos os direitos reservados.</span><span>Estratégia · Execução · Tecnologia</span></div>
  </footer>;
}
