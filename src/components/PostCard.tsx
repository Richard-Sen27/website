import Link from "next/link";

import { formatDate, type Post } from "@/lib/posts";

export default function PostCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="flex flex-col gap-1.5 transition-colors duration-300 hover:text-accent"
    >
      <div className="flex items-center gap-3 note">
        <time dateTime={post.date}>{formatDate(post.date)}</time>
        <span aria-hidden>·</span>
        <span>{post.readingMinutes} min read</span>
        {post.draft ? (
          <span className="text-warning">
            draft
          </span>
        ) : null}
      </div>

      <h2 className="text-(length:--text-h3)">
        {post.title}
      </h2>

      <p className="text-ink-muted">
        {post.description}
      </p>
    </Link>
  );
}
