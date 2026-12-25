import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/** Reset scroll to the top on every route change, so a new page never opens
 *  part-way down (e.g. landing on the footer after navigating on a phone). */
export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}
