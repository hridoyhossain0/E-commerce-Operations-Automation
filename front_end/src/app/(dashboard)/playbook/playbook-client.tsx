"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronRight } from "lucide-react";
import { SearchBar } from "@/components/shared/search-bar";
import { Drawer } from "@/components/ui/drawer";
import { toast } from "sonner";

type Article = {
  id: string;
  title: string;
  section: string;
  description: string;
  url: string;
};

const DEFAULT_ARTICLES: Article[] = [
  {
    id: "1",
    title: "Handling Missing Address Exceptions",
    section: "Exception Types",
    description: "Learn how to triage and resolve orders with missing or incomplete shipping addresses.",
    url: "/playbook#missing-address",
  },
  {
    id: "2",
    title: "Low Stock Alert Workflow",
    section: "Resolution Workflows",
    description: "Step-by-step process for addressing low stock and negative inventory exceptions.",
    url: "/playbook#low-stock",
  },
  {
    id: "3",
    title: "SLA Breach Escalation",
    section: "Resolution Workflows",
    description: "When and how to escalate SLA breaches to the appropriate team.",
    url: "/playbook#sla-breach",
  },
  {
    id: "4",
    title: "Duplicate Order Detection",
    section: "Best Practices",
    description: "Best practices for identifying and merging duplicate orders.",
    url: "/playbook#duplicate-order",
  },
  {
    id: "5",
    title: "Customer Confirmation Process",
    section: "Exception Types",
    description: "How to handle exceptions that require customer confirmation before proceeding.",
    url: "/playbook#customer-confirmation",
  },
];

export function PlaybookClient() {
  const [articles, setArticles] = React.useState<Article[]>([]);
  const [search, setSearch] = React.useState("");
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false);

  React.useEffect(() => {
    const filtered = DEFAULT_ARTICLES.filter((article) =>
      article.title.toLowerCase().includes(search.toLowerCase()) ||
      article.section.toLowerCase().includes(search.toLowerCase()) ||
      article.description.toLowerCase().includes(search.toLowerCase())
    );
    setArticles(filtered);
  }, [search]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-display text-[var(--text-primary)]">Operations Playbook</h1>
          <p className="text-body text-[var(--text-secondary)]">
            Comprehensive guide to common operations scenarios, best practices, and resolution workflows.
          </p>
        </div>
        <Button onClick={() => setIsDrawerOpen(true)}>
          <ChevronRight className="mr-2 h-4 w-4" />
          Guide
        </Button>
      </div>

      <SearchBar 
        placeholder="Search articles..." 
        value={search} 
        onChange={(value: string) => setSearch(value)} 
        className="w-full md:w-3/4" 
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-h3">Sections</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <div className="bg-[var(--surface-2)] rounded-md p-2">
              <Button variant="outline" onClick={() => setIsDrawerOpen(true)}>
                <ChevronRight className="mr-2 h-4 w-4" />
                Exception Types
              </Button>
            </div>
            <div className="bg-[var(--surface-2)] rounded-md p-2">
              <Button variant="outline" onClick={() => setIsDrawerOpen(true)}>
                <ChevronRight className="mr-2 h-4 w-4" />
                Resolution Workflows
              </Button>
            </div>
            <div className="bg-[var(--surface-2)] rounded-md p-2">
              <Button variant="outline" onClick={() => setIsDrawerOpen(true)}>
                <ChevronRight className="mr-2 h-4 w-4" />
                Best Practices
              </Button>
            </div>
            <div className="bg-[var(--surface-2)] rounded-md p-2">
              <Button variant="outline" onClick={() => setIsDrawerOpen(true)}>
                <ChevronRight className="mr-2 h-4 w-4" />
                SLA Reference
              </Button>
            </div>
            <div className="bg-[var(--surface-2)] rounded-md p-2">
              <Button variant="outline" onClick={() => setIsDrawerOpen(true)}>
                <ChevronRight className="mr-2 h-4 w-4" />
                FAQ
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {articles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-h3">Recent Articles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {articles.map((article) => (
              <div key={article.id} className="border-b border-[var(--border)]/50 pb-4 mt-4">
                <div className="flex flex-col md:flex-row">
                  <div className="flex-1">
                    <h2 className="text-lg font-medium text-[var(--text-primary)]">{article.title}</h2>
                    <p className="text-sm text-[var(--text-muted)]">{article.section}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <a href={article.url} className="text-[var(--accent)] hover:underline">
                      Read →
                    </a>
                  </div>
                </div>
                <p className="text-sm text-[var(--text-muted)] mt-2">{article.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {isDrawerOpen && (
        <Drawer open={true} onOpenChange={() => setIsDrawerOpen(false)} title="Playbook" size="lg" showClose={true}>
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-h3">Search Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {articles.length === 0 ? (
                  <div className="text-center py-8 text-[var(--text-muted)]">
                    No articles found matching your search.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {articles.map((article) => (
                      <div key={article.id} className="border-b border-[var(--border)]/50 pb-4 mt-4">
                        <div className="flex flex-col md:flex-row">
                          <div className="flex-1">
                            <h2 className="text-lg font-medium text-[var(--text-primary)]">{article.title}</h2>
                            <p className="text-sm text-[var(--text-muted)]">{article.section}</p>
                          </div>
                          <div className="flex-shrink-0">
                            <a href={article.url} className="text-[var(--accent)] hover:underline">
                              Read
                            </a>
                          </div>
                        </div>
                        <p className="text-sm text-[var(--text-muted)] mt-2">{article.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </Drawer>
      )}
    </div>
  );
}