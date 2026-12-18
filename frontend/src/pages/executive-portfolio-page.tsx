import { Link } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ExecutivePortfolioPage() {
  return <Card><CardHeader><CardTitle>Project Portfolio</CardTitle></CardHeader><CardContent className="space-y-3"><p className="text-sm text-[#000000]/65">The full Executive Project Portfolio table is planned for Phase 4.</p><Link className="text-sm font-semibold text-[#FF0000] underline-offset-4 hover:underline" to="/executive/overview">Return to Executive Overview</Link></CardContent></Card>;
}
