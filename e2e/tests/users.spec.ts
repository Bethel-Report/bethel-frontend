import { test } from "../helpers/fixtures"
import { deleteOwnAccount } from "../helpers/auth"
import { manageUser } from "../helpers/user-management"

test("usuários: consulta, edição, permissões e autoexclusão", async ({
  admin,
  member,
}) => {
  test.setTimeout(120_000)
  await manageUser(admin.page, member.page, {
    id: member.account.id,
    email: member.account.email,
    bethelName: member.bethel.name,
  })
  await deleteOwnAccount(member.page, () => {
    member.account.deleted = true
  })
})
