import {
  FileText,
  Code,
  BookOpen,
  Server,
  ExternalLink,
  GraduationCap,
} from 'lucide-react';

const GITHUB_BASE =
  'https://github.com/its-johnny/ZENY/blob/main/docs';

interface DocLink {
  title: string;
  description: string;
  href: string;
  icon: React.ElementType;
  external?: boolean;
}

const academicDocs: DocLink[] = [
  {
    title: 'Memoria del Proyecto (TFG)',
    description:
      'Documento principal del Trabajo de Fin de Grado: objetivos, metodología, resultados y conclusiones.',
    href: `${GITHUB_BASE}/TFG.md`,
    icon: GraduationCap,
    external: true,
  },
  {
    title: 'Manual Técnico',
    description:
      'Arquitectura del sistema, modelos de datos, flujos de autenticación, despliegue y configuración.',
    href: `${GITHUB_BASE}/Manual_Tecnico.md`,
    icon: Code,
    external: true,
  },
  {
    title: 'Manual de Usuario',
    description:
      'Guía de uso de la plataforma: registro, compra de entradas, escaneo y gestión de eventos.',
    href: `${GITHUB_BASE}/Manual_Usuario.md`,
    icon: BookOpen,
    external: true,
  },
];

const apiDocs: DocLink[] = [
  {
    title: 'GraphQL Playground',
    description:
      'Explorador interactivo del esquema GraphQL (solo en desarrollo).',
    href: 'http://localhost:4000/graphiql',
    icon: Server,
    external: true,
  },
  {
    title: 'GraphQL SDL',
    description: 'Esquema GraphQL en formato SDL exportado desde Absinthe.',
    href: 'http://localhost:4000/docs/graphql.sdl',
    icon: FileText,
    external: true,
  },
  {
    title: 'OpenAPI (REST/Webhooks)',
    description:
      'Especificación OpenAPI para endpoints REST de webhooks y scanner.',
    href: 'http://localhost:4000/docs/openapi.json',
    icon: FileText,
    external: true,
  },
];

const devDocs: DocLink[] = [
  {
    title: 'Setup Guide',
    description: 'Prerrequisitos, Docker Compose, variables de entorno y primer arranque.',
    href: `${GITHUB_BASE}/SETUP.md`,
    icon: FileText,
    external: true,
  },
  {
    title: 'Arquitectura',
    description: 'Visión general del sistema, módulos, modelos de datos y flujo de auth.',
    href: `${GITHUB_BASE}/ARCHITECTURE.md`,
    icon: Code,
    external: true,
  },
  {
    title: 'Despliegue',
    description: 'Docker build, Kubernetes, migraciones y rollback.',
    href: `${GITHUB_BASE}/DEPLOYMENT.md`,
    icon: Server,
    external: true,
  },
  {
    title: 'Troubleshooting',
    description: 'Problemas comunes, depuración y análisis de logs.',
    href: `${GITHUB_BASE}/TROUBLESHOOTING.md`,
    icon: FileText,
    external: true,
  },
];

function DocCard({ doc }: { doc: DocLink }) {
  const Icon = doc.icon;

  return (
    <a
      href={doc.href}
      target={doc.external ? '_blank' : undefined}
      rel={doc.external ? 'noopener noreferrer' : undefined}
      className="group flex gap-4 rounded-lg border border-border/60 bg-card p-5 transition-colors hover:border-primary/40 hover:bg-card/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
          {doc.title}
          {doc.external && (
            <ExternalLink className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
          )}
        </h3>
        <p className="mt-1 text-sm text-foreground-secondary leading-relaxed">
          {doc.description}
        </p>
      </div>
    </a>
  );
}

export const metadata = {
  title: 'Documentación — ZENY',
  description:
    'Índice de documentación del proyecto ZENY: memoria TFG, manuales técnico y de usuario, y referencia API.',
};

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Documentación
        </h1>
        <p className="mt-3 text-lg text-foreground-secondary">
          Índice completo de la documentación del proyecto ZENY — Trabajo de Fin
          de Grado.
        </p>
      </div>

      {/* Academic / TFG docs */}
      <section className="mb-10" aria-labelledby="academic-heading">
        <h2
          id="academic-heading"
          className="mb-4 text-xl font-semibold text-foreground"
        >
          Documentación Académica
        </h2>
        <div className="grid gap-3 sm:grid-cols-1">
          {academicDocs.map((doc) => (
            <DocCard key={doc.title} doc={doc} />
          ))}
        </div>
      </section>

      {/* API Reference */}
      <section className="mb-10" aria-labelledby="api-heading">
        <h2
          id="api-heading"
          className="mb-4 text-xl font-semibold text-foreground"
        >
          Referencia API
        </h2>
        <p className="mb-4 text-sm text-foreground-secondary">
          Los enlaces de API apuntan al servidor de desarrollo local (
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
            localhost:4000
          </code>
          ). Asegúrate de tener el backend en ejecución.
        </p>
        <div className="grid gap-3 sm:grid-cols-1">
          {apiDocs.map((doc) => (
            <DocCard key={doc.title} doc={doc} />
          ))}
        </div>
      </section>

      {/* Developer docs */}
      <section className="mb-10" aria-labelledby="dev-heading">
        <h2
          id="dev-heading"
          className="mb-4 text-xl font-semibold text-foreground"
        >
          Documentación para Desarrolladores
        </h2>
        <div className="grid gap-3 sm:grid-cols-1">
          {devDocs.map((doc) => (
            <DocCard key={doc.title} doc={doc} />
          ))}
        </div>
      </section>

      {/* Footer note */}
      <footer className="mt-12 border-t border-border/50 pt-6">
        <p className="text-sm text-foreground-secondary">
          Los documentos Markdown se renderizan en GitHub. Para versiones PDF,
          consulta la carpeta{' '}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
            docs/pdf/
          </code>{' '}
          del repositorio o genera los PDFs con{' '}
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
            pnpm run docs:pdf
          </code>
          .
        </p>
      </footer>
    </div>
  );
}
