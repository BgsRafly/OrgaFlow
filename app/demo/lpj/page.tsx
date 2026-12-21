import { RoleHead } from "../org-bits";
import { LpjList } from "./lpj-list";

export default function DemoLpj() {
  return (
    <>
      <RoleHead title="LPJ" href="/demo/lpj/baru" label="Ajukan LPJ" />
      <LpjList />
    </>
  );
}
