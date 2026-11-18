import Link from "next/link";
import { getDictionary } from "@/lib/locales";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";

export default function EnglishNotFound() {
  const dict = getDictionary("en");

  return (
    <main className="flex min-h-screen items-center justify-center py-16">
      <Container className="flex max-w-md flex-col items-center text-center">
        <span className="text-6xl font-extrabold tracking-tight text-primary">
          404
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {dict.notFound.title}
        </h1>
        <p className="mt-3 text-sm text-muted">
          {dict.notFound.description}
        </p>
        <div className="mt-8">
          <Link href="/en">
            <Button variant="primary" size="md">
              {dict.notFound.backHome}
            </Button>
          </Link>
        </div>
      </Container>
    </main>
  );
}
