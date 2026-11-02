"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Arrow } from "./icons";

export type NotFoundCopy = {
  title: string;
  body: string;
  home: { label: string; href: string };
  links: { label: string; href: string }[];
};

// The not-found file gets no params, so the server sends the (short) 404 text
// for every language and this picks the one in the address.
export function NotFoundText({ copy, locale }: { copy: Record<string, NotFoundCopy>; locale?: string }) {
  const { lang } = useParams<{ lang?: string }>() ?? {};
  const pick = locale ?? lang;
  const c = (pick && copy[pick]) || copy.en;
  return (
    <div className="hero-in">
      <p aria-hidden className="num font-display text-[6.5rem] leading-[0.8] font-light text-sun italic md:text-[10rem]">
        404
      </p>
      <h1 className="mt-8 font-display text-display-md text-balance md:mt-10">{c.title}</h1>
      <p className="mt-5 max-w-lg text-lead text-ink-soft">{c.body}</p>
      <Link href={c.home.href} className="btn btn-primary mt-9">
        {c.home.label} <Arrow />
      </Link>
      <ul className="mt-12 max-w-lg border-t border-line">
        {c.links.map((l) => (
          <li key={l.href} className="border-b border-line">
            <Link href={l.href} className="group flex items-center justify-between gap-6 py-4 font-display text-[1.45rem] leading-tight">
              <span className="link-static">{l.label}</span>
              <Arrow className="size-5 text-forest" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
