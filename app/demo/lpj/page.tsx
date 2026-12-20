import { NewButton, PageHead } from "../_ui";
import { LpjList } from "./lpj-list";

export default function DemoLpj() {
  return (
    <>
      <PageHead
        title="LPJ bertahap"
        subtitle="Setiap LPJ diperiksa berurutan, tahap demi tahap."
        action={<NewButton href="/demo/lpj/baru">Ajukan LPJ</NewButton>}
      />
      <LpjList />
    </>
  );
}
