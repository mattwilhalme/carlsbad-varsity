"use client";

import { StoryImage } from "@/components/StoryImage";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type DirectorySchool = { slug: string; name: string; city: string; logo: string; initials: string; primary: string; accent: string; ink: string; href: string };
const pacific = "America/Los_Angeles";
const longDate = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: pacific });
const shortDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: pacific,
});
const dateKey = new Intl.DateTimeFormat("en-CA", { dateStyle: "short", timeZone: pacific });

function searchText(text: string) {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function PublicationNavigation({ directory }: { directory: DirectorySchool[] }) {
  const [date, setDate] = useState<Date>();
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const update = () => setDate(new Date());
    update();
    const interval = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const results = directory.filter((school) => searchText(`${school.name} ${school.city}`).includes(searchText(query)));
  return (
    <div className="publication-header-row">
      <time className="publication-date" dateTime={date ? dateKey.format(date) : undefined}>
        {date && <><span className="date-long">{longDate.format(date)}</span><span className="date-short">{shortDate.format(date)}</span></>}
      </time>
      <nav className="publication-nav" aria-label="Publication">
        <button ref={toggle} className="schools-toggle" type="button" aria-haspopup="dialog" aria-controls="school-directory" onClick={() => {
          menu.current?.removeAttribute("open");
          dialog.current?.showModal();
          search.current?.focus();
        }}>Schools <span aria-hidden="true">▾</span></button>
        <Link className="desktop-nav-link" href="/about/">About Us</Link>
        <Link className="desktop-nav-link coverage-nav-button" href="/request-coverage/">Request Coverage</Link>
        <details className="publication-menu" ref={menu} onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary aria-label="Publication menu">☰</summary>
          <div>
            <Link href="/about/" onClick={() => menu.current?.removeAttribute("open")}>About Us</Link>
            <Link href="/request-coverage/" onClick={() => menu.current?.removeAttribute("open")}>Request Coverage</Link>
          </div>
        </details>
      </nav>
      <dialog className="school-directory" id="school-directory" aria-labelledby="school-directory-title" ref={dialog}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.close();
          }
        }}
        onClose={() => { setQuery(""); toggle.current?.focus(); }}>
        <div className="directory-title">
          <h2 id="school-directory-title">Find your school</h2>
          <button type="button" aria-label="Close school directory" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <label className="visually-hidden" htmlFor="school-search">Search by school or city</label>
        <input id="school-search" ref={search} type="search" placeholder="Search by school or city" value={query} onChange={(event) => setQuery(event.target.value)} />
        <p className="visually-hidden" role="status">{results.length} {results.length === 1 ? "school" : "schools"} found</p>
        {results.length ? <ul>{results.map((school) => (
          <li key={school.slug}>
            <Link href={school.href} onClick={() => dialog.current?.close()}>
              {school.logo ? <StoryImage src={school.logo} alt="" width={34} height={34} sizes="34px" /> : <span className="directory-initials" aria-hidden="true"
                style={{ backgroundColor: school.primary, borderColor: school.accent, color: school.ink }}>
                {school.initials}
              </span>}
              <span><strong>{school.name}</strong><small>{school.city}</small></span>
              <span aria-hidden="true">›</span>
            </Link>
          </li>
        ))}</ul> : <p>No schools found.</p>}
      </dialog>
    </div>
  );
}
