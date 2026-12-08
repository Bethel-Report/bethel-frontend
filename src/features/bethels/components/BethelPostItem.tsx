import { Newspaper } from "lucide-react"
import { Link } from "react-router"
import { Avatar, AvatarFallback } from "@/shared/components/avatar"
import { Badge } from "@/shared/components/badge"
import type { Bethel } from "../api/bethels"
import type { Publication } from "@/features/posts/api/publications"
import { formatPostDate } from "@/features/posts/formatPostDate"
import {
  publicationBethelLabel,
  publicationTypeLabels,
  publicationUrl,
} from "@/features/posts/model"

type BethelPostItemProps = {
  post: Publication
  bethel?: Bethel
  management?: boolean
}

export function BethelPostItem({
  post,
  bethel,
  management,
}: BethelPostItemProps) {
  const date = post.activityDate ?? post.createdAt
  return (
    <li className="py-4 sm:py-6">
      <article className="flex flex-col gap-5 sm:flex-row">
        <div className="flex h-36 w-full shrink-0 items-center justify-center overflow-hidden rounded-md bg-secondary text-primary sm:h-32 sm:w-44">
          <Newspaper aria-hidden="true" className="size-9" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-secondary px-2 py-1 text-xs uppercase text-primary shadow-none hover:bg-secondary">
              {publicationTypeLabels[post.type]}
            </Badge>
            <time dateTime={date} className="text-sm text-muted-foreground">
              {formatPostDate(date)}
            </time>
          </div>
          <h3 className="mt-2 font-display text-lg font-bold leading-snug">
            <Link
              to={publicationUrl(post.id, management)}
              className="rounded-sm hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {post.title}
            </Link>
          </h3>
          <p className="mt-2 line-clamp-3 break-words text-md leading-relaxed text-muted-foreground">
            {post.content}
          </p>
          <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
            <Avatar className="size-7">
              <AvatarFallback className="bg-secondary text-xs font-semibold text-primary">
                {bethel ? "BN" : post.bethelId === null ? "GC" : "B"}
              </AvatarFallback>
            </Avatar>
            <span>
              {publicationBethelLabel(post, bethel?.name)}
              {bethel && ` · ${bethel.city}`}
            </span>
          </div>
        </div>
      </article>
    </li>
  )
}
