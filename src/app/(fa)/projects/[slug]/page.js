import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { ProjectDetailView } from "@/components/projects/ProjectDetailView";
import { getProjectDetail } from "@/modules/projects/projects.service";

/**
 * Generate metadata dynamically for the Persian project detail route.
 */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const dict = getDictionary("fa");
  const project = await getProjectDetail(slug, "fa");

  if (!project) {
    return {
      title: `${dict.projectDetail?.notFoundTitle || "پروژه پیدا نشد"} | ${dict.siteTitle}`,
    };
  }

  const title = `${project.title} | ${dict.siteTitle}`;
  const description = project.shortDescription || dict.siteDescription;

  const metadata = {
    title,
    description,
    alternates: {
      canonical: `/projects/${slug}`,
    },
    openGraph: {
      title,
      description,
      type: "article",
      url: `/projects/${slug}`,
    },
  };

  if (project.coverImage?.url) {
    metadata.openGraph.images = [
      {
        url: project.coverImage.url,
        alt: project.coverImage.altText || project.title,
      },
    ];
  }

  return metadata;
}

/**
 * Persian Project Detail Dynamic Route (/projects/[slug]).
 */
export default async function PersianProjectDetailPage({ params }) {
  const { slug } = await params;
  const project = await getProjectDetail(slug, "fa");

  if (!project) {
    notFound();
  }

  const dict = getDictionary("fa");

  return (
    <main className="py-12 sm:py-20">
      <Container>
        <ProjectDetailView project={project} dict={dict} locale="fa" />
      </Container>
    </main>
  );
}