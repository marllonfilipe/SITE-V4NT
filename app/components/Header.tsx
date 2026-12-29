"use client";

import { useEffect, useState } from "react";
import { academyEntry, academyRegistration } from "../academy/paths";

const sectionLinks = [["Soluções", "#solucoes"], ["VANT Platform", "#platform-apresentacao"], ["Como funciona", "#metodo"], ["Cases", "#cases"], ["Sobre", "#sobre"]] as const;
const academyAnchor = "#academy-inicio";

function AcademyAccessActions({ onClick }: { onClick?: () => void }) {
  return <div className="academy-access-actions">
    <a className="button button-small button-ghost" href={academyEntry} onClick={onClick}>Login</a>
    <a className="button button-small" href={academyRegistration} onClick={onClick}>Cadastro</a>
  </div>;
}

export function Header({ academy = false }: { academy?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeHref, setActiveHref] = useState("#inicio");
  const [academySelected, setAcademySelected] = useState(false);
  const [platformSelected, setPlatformSelected] = useState(false);
  const showingAcademy = academy || academySelected;
  useEffect(() => {
    const isAcademyHash = (hash: string) => {
      if (!hash || hash === "#") return false;
      if (hash.startsWith("#academy-")) return true;
      try {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        return Boolean(target?.closest(".academy-page-embedded"));
      } catch {
        return false;
      }
    };
    const onScroll = () => setScrolled(window.scrollY > 24);
    const syncArea = () => {
      const hash = window.location.hash;
      const inAcademy = isAcademyHash(hash);
      setAcademySelected(inAcademy);
      setPlatformSelected(!inAcademy && (hash === "#platform-apresentacao" || Boolean(document.querySelector(".platform-section:target"))));
    };
    const sections = ["inicio", ...sectionLinks.map(([, href]) => href.slice(1))].map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActiveHref(`#${visible.target.id}`);
    }, { rootMargin: "-28% 0px -58%", threshold: [0, .2, .5, .8] });
    onScroll();
    if (!academy && window.location.pathname === "/") {
      setAcademySelected(false);
    } else {
      syncArea();
    }
    sections.forEach(section => observer.observe(section));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", syncArea);
    window.addEventListener("popstate", syncArea);
    return () => { observer.disconnect(); window.removeEventListener("scroll", onScroll); window.removeEventListener("hashchange", syncArea); window.removeEventListener("popstate", syncArea); };
  }, [academy]);
  const resolveHref = (href: string) => academy ? `/${href}` : href;
  const brandHref = academy ? "/" : "#inicio";
  const isActive = (href: string) => !showingAcademy && (platformSelected ? href === "#platform-apresentacao" : activeHref === href);
  const academyClass = showingAcademy ? "is-active" : "";
  const selectAcademy = (closeMenu = false) => {
    setAcademySelected(true);
    setPlatformSelected(false);
    if (closeMenu) setOpen(false);
  };
  const selectSection = (href: string, closeMenu = false) => {
    if (!academy) {
      setAcademySelected(false);
      setPlatformSelected(href === "#platform-apresentacao");
    }
    if (closeMenu) setOpen(false);
  };
  return <>
  <header className={`site-header ${scrolled ? "is-scrolled" : ""}`} data-showing-academy={showingAcademy ? "true" : "false"}>
    <div className="header-inner">
      <a className="brand" href={brandHref} aria-label="VANT - início" onClick={() => selectSection("#inicio")}><img src="/images/vant-logo.webp" alt="VANT" decoding="async" /></a>
      <nav className="desktop-nav" aria-label="Navegação principal">{sectionLinks.map(([label, href]) => <a className={isActive(href) ? "is-active" : ""} key={href} href={resolveHref(href)} onClick={() => selectSection(href)}>{label}</a>)}<a className={academyClass} href={academyAnchor} onClick={() => selectAcademy()}>VANT Academy</a></nav>
      {showingAcademy
        ? <div className="header-cta header-cta-academy"><AcademyAccessActions /></div>
        : <a className="button button-small header-cta header-cta-site" href="#diagnostico">Diagnosticar minha operação</a>}
      <button className="menu-button" aria-expanded={open} aria-controls="mobile-menu" aria-label="Abrir menu" onClick={() => setOpen(!open)}><span /><span /></button>
    </div>
    <nav id="mobile-menu" className={`mobile-nav ${open ? "is-open" : ""}`} aria-label="Navegação móvel">
      {sectionLinks.map(([label, href]) => <a className={isActive(href) ? "is-active" : ""} key={href} href={resolveHref(href)} onClick={() => selectSection(href, true)}>{label}</a>)}
      <a className={academyClass} href={academyAnchor} onClick={() => selectAcademy(true)}>VANT Academy</a>
      {showingAcademy
        ? <div className="mobile-cta-academy"><AcademyAccessActions onClick={() => setOpen(false)} /></div>
        : <a className="button mobile-cta-site" href="#diagnostico" onClick={() => setOpen(false)}>Diagnosticar minha operação</a>}
    </nav>
  </header>
  {showingAcademy
    ? <div className="mobile-sticky-cta academy-sticky-actions" data-showing-academy="true"><AcademyAccessActions /></div>
    : <a className="mobile-sticky-cta site-sticky-cta" data-showing-academy="false" href="#diagnostico">Diagnosticar minha operação <span className="arrow" aria-hidden="true">→︎</span></a>}
  </>;
}

