// biome-ignore-all lint/performance/noImgElement: Preserve the original profile and loading assets.
"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, useState } from "react";
import toast from "react-hot-toast";
import { saveProfile } from "@/app/actions/profile";
import type { LegacyProfile } from "@/lib/profile";
import profileStyle from "@/styles/compStyles/profile.module.css";

export const GetUserData = ({
  profile,
  avatarUrls,
  continueTo,
}: {
  profile: LegacyProfile;
  avatarUrls: string[];
  continueTo?: string;
}) => {
  const router = useRouter();
  const [userData, setUserData] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(profile);
  const [failedAvatarUrls, setFailedAvatarUrls] = useState<string[]>([]);
  const requiresUsername = !userData.username;
  const googleAvatar = avatarUrls.find((url) => !failedAvatarUrls.includes(url));

  function onAvatarError() {
    if (googleAvatar)
      setFailedAvatarUrls((urls) => (urls.includes(googleAvatar) ? urls : [...urls, googleAvatar]));
  }

  async function updateUser() {
    const payload = new FormData();
    payload.set("firstName", formData.firstName);
    payload.set("lastName", formData.lastName);
    payload.set("username", formData.username);
    payload.set("deskripsi", formData.deskripsi);

    setSaving(true);
    try {
      const result = await saveProfile(payload);
      if (result.kind !== "success") {
        toast.error(result.message);
        return;
      }
      setUserData(formData);
      setEditing(false);
      toast.success("Profile Berhasil Diupdate!");
      if (requiresUsername && continueTo && continueTo !== "/profile") router.replace(continueTo);
    } catch {
      toast.error("Profil belum tersimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 pt-8 sm:px-6 sm:pt-10">
      <img
        key={googleAvatar ?? "/PhotoProfile.png"}
        src={googleAvatar ?? "/PhotoProfile.png"}
        alt="Avatar"
        referrerPolicy="no-referrer"
        width={150}
        height={150}
        className="h-32 w-32 rounded-full object-cover sm:h-[150px] sm:w-[150px]"
        ref={(image) => {
          // The browser can finish loading the server-rendered image before hydration.
          if (googleAvatar && image?.complete && image.naturalWidth === 0) {
            onAvatarError();
          }
        }}
        onError={googleAvatar ? onAvatarError : undefined}
      />
      <h1 className="mt-3 mb-1 break-words text-center font-poppins text-2xl font-bold sm:text-3xl">
        {userData.firstName} {userData.lastName}
      </h1>
      {userData.username && (
        <p className="mt-1 break-all text-center font-poppins text-lg font-semibold sm:text-2xl">
          {userData.username}
        </p>
      )}
      {userData.createdAt && (
        <p className="mt-1 text-center font-poppins text-sm text-cw-primary sm:text-base">
          joined{" "}
          {new Date(userData.createdAt).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      )}
      <p className="mt-3 max-w-prose break-words text-center font-poppins text-base sm:text-xl">
        {userData.deskripsi
          ? userData.deskripsi
          : `Welcome to cookwizard ${userData.username || userData.firstName}!`}
      </p>

      {editing || requiresUsername ? (
        <div className="mt-6 w-full max-w-[600px]">
          {requiresUsername && (
            <p className="mb-4 text-center font-poppins text-base">
              Pilih username untuk mulai membuat resep.
            </p>
          )}
          <form className="flex w-full flex-col gap-4">
            <div className="flex w-full flex-col gap-2">
              <label htmlFor="firstName" className="font-poppins text-sm">
                First Name
              </label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData?.firstName ?? ""}
                onChange={handleInputChange}
                placeholder="First Name"
                className={profileStyle.inputStyle}
              />
            </div>
            <div className="flex w-full flex-col gap-2">
              <label htmlFor="lastName" className="font-poppins text-sm">
                Last Name
              </label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData?.lastName ?? ""}
                onChange={handleInputChange}
                placeholder="Last Name"
                className={profileStyle.inputStyle}
              />
            </div>
            <div className="flex w-full flex-col gap-2">
              <label htmlFor="username" className="font-poppins text-sm">
                Username
              </label>
              <input
                type="text"
                id="username"
                name="username"
                value={formData?.username ?? ""}
                onChange={handleInputChange}
                placeholder="Username"
                className={profileStyle.inputStyle}
              />
            </div>
            <div className="flex w-full flex-col gap-2">
              <label htmlFor="deskripsi" className="font-poppins text-sm">
                Deskripsi
              </label>
              <textarea
                id="deskripsi"
                name="deskripsi"
                value={formData?.deskripsi ?? ""}
                onChange={handleInputChange}
                placeholder="Deskripsi"
                className={profileStyle.inputStyleDeskripsi}
              />
            </div>
          </form>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={updateUser}
              disabled={saving}
              aria-busy={saving}
              className={profileStyle.buttonStyle}
            >
              Simpan
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setFormData(userData);
            setEditing(true);
          }}
          className="mt-5 rounded-md border-2 border-cw-primary px-6 py-2 font-poppins text-base text-cw-background transition-colors hover:bg-cw-background hover:text-white sm:text-lg"
        >
          Edit Profil
        </button>
      )}
      <div className="my-10 h-0.5 w-full max-w-[872px] bg-cw-background/80" />
    </section>
  );
};
