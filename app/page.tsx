import { AddFund } from "@/components/add-fund";
import { Checker } from "@/components/checker";
import { FundList } from "@/components/fund-list";
import { getFunds } from "@/lib/funds";

/** A static page: visits never reach the database. lib/funds.ts sets how often it is rebuilt. */
export default async function Home() {
  const funds = await getFunds();

  return (
    <Checker funds={funds}>
      <FundList funds={funds} />
      <AddFund />
    </Checker>
  );
}
