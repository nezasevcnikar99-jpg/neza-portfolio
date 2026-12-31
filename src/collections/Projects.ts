import type { CollectionConfig } from "payload";
import { CATEGORIES } from "../lib/categories";
import { refreshMediaUsage } from "../lib/media-usage";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const Projects: CollectionConfig = {
  slug: "projects",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "year", "category"],
    description:
      "Vrstni red spreminjaš tako, da projekt z ročico na levi povlečeš gor ali dol. Na prvi strani so projekti razvrščeni po letih (najnovejši zgoraj), znotraj istega leta pa v tem vrstnem redu.",
  },
  // Drag-and-drop order in the list (Payload stores it in "_order").
  orderable: true,
  access: {
    read: () => true,
  },
  hooks: {
    // Keeps the "used on the site" mark on every picture current.
    afterChange: [
      async ({ doc, req }) => {
        await refreshMediaUsage(req);
        return doc;
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        await refreshMediaUsage(req);
        return doc;
      },
    ],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "subtitle",
      type: "text",
      label: "Podnaslov",
      admin: {
        description: "Prikazan pod naslovom na strani projekta.",
      },
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: {
        position: "sidebar",
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => {
            if (value) return value;
            if (data?.title) return slugify(data.title);
            return value;
          },
        ],
      },
    },
    {
      name: "gridSize",
      type: "select",
      label: "Dimenzija na prvi strani",
      defaultValue: "auto",
      // The grid has two shapes, a square cell and a wide one two cells across.
      // The stored values are kept from an earlier grid because this column is a
      // Postgres enum; the two shapes that no longer exist are reset to "auto"
      // before each build, in scripts/apply-schema.mjs.
      options: [
        { label: "Samodejno", value: "auto" },
        { label: "Kvadrat", value: "1x1" },
        { label: "Ležeče", value: "2x1" },
      ],
      admin: {
        position: "sidebar",
        description:
          "Oblika naslovne slike v mreži na prvi strani: ležeča zasede dve polji, kvadrat eno. Pri »Samodejno« obliko določi naslovna slika sama.",
      },
    },
    {
      name: "asText",
      type: "checkbox",
      label: "Postavi kot besedilo",
      defaultValue: false,
      admin: {
        position: "sidebar",
        description:
          "Za eseje in druga pisna dela: besedilo teče po sredini strani za branje, slike stojijo ob strani, vse po vrsti in s podnapisi. Ni vezano na kategorijo.",
      },
    },
    {
      name: "category",
      type: "select",
      label: "Vrsta dela",
      required: true,
      options: CATEGORIES.map((value) => ({ label: value, value })),
      admin: {
        description: "Izpiše se nad naslovom projekta in v arhivu, kjer je tudi filter.",
      },
    },
    {
      name: "year",
      type: "number",
      required: true,
      min: 1900,
      max: 2100,
    },
    {
      name: "quote",
      type: "text",
      admin: {
        description: "Kratek citat. Izpiše se v opisu projekta (pod slikami), na prvi strani pa namesto slike, če projekt nima naslovne slike.",
      },
    },
    {
      name: "indexFocal",
      type: "group",
      label: "Izrez naslovne slike na prvi strani",
      admin: {
        // Replaced by a crosshair on the picture itself — the two numbers below
        // are still what gets stored, this only fills them in by clicking.
        components: {
          Field: "/components/admin/IndexFocalField#IndexFocalField",
        },
      },
      fields: [
        { name: "x", type: "number", min: 0, max: 100, label: "Vodoravno (%)" },
        { name: "y", type: "number", min: 0, max: 100, label: "Navpično (%)" },
      ],
    },
    {
      name: "heroImage",
      type: "upload",
      relationTo: "media",
      label: "Naslovna slika",
      admin: {
        description: "Na prvi strani v mreži in na traku ter prva slika na traku projekta.",
      },
    },
    {
      name: "intro",
      type: "textarea",
      admin: {
        description: "Uvodni odstavek v opisu projekta, pod slikami.",
      },
    },
    {
      name: "stranka",
      type: "text",
      label: "Stranka",
    },
    {
      name: "vloga",
      type: "text",
      label: "Vloga",
    },
    {
      name: "concept",
      type: "richText",
      label: "Koncept",
    },
    {
      // Only essays print a notes apparatus; hidden elsewhere to keep the form short.
      name: "notes",
      type: "textarea",
      label: "Opombe",
      admin: {
        condition: (data) => data?.asText === true,
        description:
          "Ena opomba v vrstici, po vrsti – prva vrstica je opomba 1. V besedilu (Koncept) napiši številko in jo označi kot nadpisano (x²); na strani postane povezava do opombe.",
      },
    },
    {
      name: "sources",
      type: "textarea",
      label: "Viri",
      admin: {
        condition: (data) => data?.asText === true,
        description: "En vir v vrstici, v vrstnem redu, v katerem naj bodo izpisani.",
      },
    },
    {
      name: "document",
      type: "upload",
      relationTo: "media",
      label: "Dokument za prenos (PDF)",
      filterOptions: { mimeType: { equals: "application/pdf" } },
      admin: {
        description:
          "Celotna knjižica, plakat ali poročilo. Na strani projekta se pokaže povezava za prenos. PDF naloži tu, v adminu – uvoz iz datotek večjih PDF-jev ne prenese.",
      },
    },
    {
      name: "documentLabel",
      type: "text",
      label: "Ime dokumenta",
      admin: {
        description: "Kako se povezava imenuje, npr. »Celotna knjižica«. Če ostane prazno, piše »Celoten dokument«.",
        condition: (data) => Boolean(data?.document),
      },
    },
    {
      // Everything the English site shows instead of the Slovene. Left empty,
      // the Slovene stands in, so an untranslated project is never blank.
      type: "collapsible",
      label: "Angleščina (English)",
      admin: { initCollapsed: true },
      fields: [
        { name: "titleEn", type: "text", label: "Title" },
        { name: "subtitleEn", type: "text", label: "Subtitle" },
        { name: "quoteEn", type: "text", label: "Quote" },
        { name: "introEn", type: "textarea", label: "Introduction" },
        { name: "conceptEn", type: "richText", label: "Concept" },
        { name: "strankaEn", type: "text", label: "Client" },
        { name: "vlogaEn", type: "text", label: "Credits" },
        { name: "documentLabelEn", type: "text", label: "Download label" },
      ],
    },
    {
      name: "gallery",
      type: "array",
      labels: { singular: "Slika", plural: "Slike projekta" },
      admin: {
        description:
          "Vse slike projekta, po vrstnem redu od zgoraj. Na strani projekta so na traku za naslovno sliko; pri eseju stojijo ob besedilu. Podnapis se izpiše pod sliko.",
      },
      fields: [
        {
          name: "image",
          type: "upload",
          relationTo: "media",
          required: true,
        },
        {
          name: "caption",
          type: "text",
          label: "Podnapis",
        },
        {
          name: "captionEn",
          type: "text",
          label: "Caption (English)",
        },
      ],
    },
  ],
};
