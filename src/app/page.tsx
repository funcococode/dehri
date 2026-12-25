import { FabricWall } from "@/components/home/FabricWall";
import { Folio } from "@/components/home/Folio";
import { Opening } from "@/components/home/Opening";
import { Rail } from "@/components/home/Rail";

export default function Home() {
  return (
    <>
      <Opening />
      <Folio />
      <FabricWall />
      <Rail />
    </>
  );
}
