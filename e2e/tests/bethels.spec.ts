import { test } from "../helpers/fixtures"
import { manageBethels } from "../helpers/bethel-management"

test("Bethéis: cadastro, edição, situação e isolamento", async ({
  admin,
  member,
  data,
}) => {
  test.setTimeout(120_000)
  await manageBethels(admin.page, member.page, (id) => data.trackBethel(id))
})
