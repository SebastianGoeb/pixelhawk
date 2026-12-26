import "@fontsource-variable/inter";
import "./style.css";
import { readAddress } from "./address.ts";
import {
  showDemo,
  showProblem,
  showPull,
  showRepo,
  showStart,
} from "./pages.ts";

async function open() {
  const page = readAddress(location.pathname);
  switch (page.kind) {
    case "start":
      return showStart();
    case "demo":
      return showDemo();
    case "repo":
      return showRepo(page.repo);
    case "pull":
      return showPull(page.repo, page.number);
    case "unknown":
      return showProblem(
        "Pixelhawk opens pull requests and repositories. This address is neither.",
      );
  }
}

open().catch(showProblem);
