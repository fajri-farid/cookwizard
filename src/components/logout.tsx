import { signOut } from "@/app/actions/auth";
import HeaderStyle from "@/styles/compStyles/header.module.css";

export function LogoutButton() {
  return (
    <form action={signOut} className="contents">
      <button type="submit" className={HeaderStyle.submenu}>
        Logout
      </button>
    </form>
  );
}
