import { signOut } from "@/app/actions/auth";
import HeaderStyle from "@/styles/compStyles/header.module.css";

export function LogoutButton({ mobile = false }: { mobile?: boolean }) {
  return (
    <form action={signOut} className="contents">
      <button
        type="submit"
        className={mobile ? HeaderStyle.mobileSubmenu : HeaderStyle.submenu}
      >
        Logout
      </button>
    </form>
  );
}
