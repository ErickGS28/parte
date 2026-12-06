import { Suspense } from "react";
import HostView from "./host-view";

export default function Page() {
  return (
    <Suspense>
      <HostView />
    </Suspense>
  );
}
