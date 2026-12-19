import { PacksList } from "@/features/packs/packs-list.tsx";

// Private page behind the host sign-in gate (see host/layout.tsx). A layout's
// `instant = false` covers only its own segment, so the page opts out of
// instant-navigation validation itself (Next flagged it as a dropped segment).
export const instant = false;

export default function PacksPage() {
  return <PacksList />;
}
