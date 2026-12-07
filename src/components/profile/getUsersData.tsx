// biome-ignore-all lint/performance/noImgElement: Preserve the original profile and loading assets.
"use client";

import { type ChangeEvent, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { saveProfile } from "@/app/actions/profile";
import type { LegacyProfile } from "@/lib/profile";
import profileStyle from "@/styles/compStyles/profile.module.css";

export const GetUserData = ({ profile }: { profile: LegacyProfile | null }) => {
  const [userData, setUserData] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(profile);

  async function updateUser() {
    if (!formData) return;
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
    } catch {
      toast.error("Profil belum tersimpan. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    setFormData((previous) => previous && { ...previous, [name]: value });
  }

  return (
    <div>
      {userData ? (
        <div className="pt-10 flex flex-col items-center px-[23vw]">
          <img src="/PhotoProfile.png" alt="Avatar" className="object-cover w-[150px] h-[150px]" />
          <p className="font-bold font-poppins text-3xl mt-3 mb-2">
            {userData.firstName} {userData.lastName}
          </p>
          <p className="font-semibold font-poppins text-2xl mt-1">{userData.username}</p>
          {userData.createdAt && (
            <p className="font-poppins text-1xl">
              joined{" "}
              {new Date(userData.createdAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          )}
          <p className="font-poppins text-xl mt-2 text-center">
            {userData.deskripsi
              ? userData.deskripsi
              : `Welcome to cookwizard ${userData.username}!`}
          </p>
          {editing ? (
            <div>
              <form className="flex flex-col items-start w-full">
                <input
                  type="text"
                  name="firstName"
                  value={formData?.firstName ?? ""}
                  onChange={handleInputChange}
                  placeholder="First Name"
                  className={profileStyle.inputStyle}
                />
                <div className="flex flex-col w-full my-2 space-y-3">
                  <label htmlFor="lastName" className="text-sm">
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
                <div className="flex flex-col w-full my-2 space-y-3">
                  <label htmlFor="username" className="text-sm">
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
                <div className="flex flex-col w-full my-2 space-y-3">
                  <label htmlFor="deskripsi" className="text-sm">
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
              <div className="flex justify-center items-center mt-4">
                <button
                  type="button"
                  onClick={updateUser}
                  disabled={saving}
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
              className="font-poppins text-[1.2rem] my-2 mt-4"
            >
              Edit Profil
            </button>
          )}
          <div className="border border-black my-10  min-h-1 w-full bg-black max-w-[95vh]"></div>
        </div>
      ) : (
        <div className="flex justify-center items-center mt-[30vh]">
          <img src="/loading/loading.gif" alt="" className="w-[300px]" />
        </div>
      )}
      <Toaster />
    </div>
  );
};
