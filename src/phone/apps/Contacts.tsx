import { t } from "../../i18n/i18n";
import { charAvatar, charName, useGame } from "../ctx";
import { Avatar } from "../Avatar";
import { AppBar } from "../AppBar";
const PEOPLE = ["mama", "erlan", "aiperi", "teacher"];
export function Contacts() {
  const { c, go } = useGame();
  return (
    <div className="app root">
      <AppBar root title={t("app.contacts")} />
      <div className="scroll list">
        {PEOPLE.map((id) => <button key={id} className="item" onClick={() => go({ app: "soz", arg: id })}>
          <Avatar name={t(charName(c, id))} colors={charAvatar(c, id)} /><span>{t(charName(c, id))}<small>💬 {t("contacts.write")}</small></span></button>)}
      </div>
    </div>
  );
}
