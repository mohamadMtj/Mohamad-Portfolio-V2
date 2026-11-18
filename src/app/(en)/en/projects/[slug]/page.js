import { notFound } from "next/navigation";
import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { ProjectDetailView } from "@/components/projects/ProjectDetailView";
import { getProjectDetail } from "@/modules/projects/projects.service";

/**
 * Generate metadata dynamically for the English project detail route.
 */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const dict = getDictionary("en");
  const project = await getProjectDetail(slug, "en");

  if (!project) {
    return {
      title: `${dict.projectDetail?.notFoundTitle || "Project Not Found"} | ${dict.siteTitle}`,
    };
  }

  const title = `${project.title} | ${dict.siteTitle}`;
  const description = project.shortDescription || dict.siteDescription;

  const metadata = {
    title,
    description,
    alternates: {
      canonical: `/en/projects/${slug}`,
    },
    openGraph: {
      title,
      description,
      type: "article",
      url: `/en/projects/${slug}`,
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
 * English Project Detail Dynamic Route (/en/projects/[slug]).
 */
export default async function EnglishProjectDetailPage({ params }) {
  const { slug } = await params;
  const project = await getProjectDetail(slug, "en");

  if (!project) {
    notFound();
  }

  const dict = getDictionary("en");

  return (
    <main className="py-12 sm:py-20">
      <Container>
        <ProjectDetailView project={project} dict={dict} locale="en" />
      </Container>
    </main>
  );
}