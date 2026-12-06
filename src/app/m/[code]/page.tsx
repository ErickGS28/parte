import { Suspense } from "react";
import DinerView from "./diner-view";

export default function Page() {
  return (
    <Suspense>
      <DinerView />
    </Suspense>
  );
}
