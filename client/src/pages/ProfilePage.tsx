import React, { FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useAppDispatch } from "../app/hooks";
import Avatar from "../components/Avatar";
import Field from "../components/Field";
import { ErrorState, LoadingNote } from "../components/States";
import { setProfile } from "../features/user/userSlice";
import { api, ApiError, clearCache, useApi } from "../lib/api";
import { useMeta } from "../lib/meta";
import { Profile } from "../types";

function ProfileForm({ profile }: { profile: Profile }) {
  const dispatch = useAppDispatch();
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const updated = await api<Profile>("/me", { method: "PATCH", auth: true, body: { name, bio } });
      clearCache();
      dispatch(setProfile(updated));
      setName(updated.name);
      setBio(updated.bio);
      toast.success("Profile saved");
    } catch (error) {
      setErrors((error as ApiError).fields || {});
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-10 max-w-xl space-y-7">
      <div className="flex items-center gap-4">
        <Avatar name={name} url={profile.photoURL} className="h-20 w-20 text-3xl" />
        <p className="text-muted">
          Signed in as {profile.email}. Your email address is never shown to readers.
        </p>
      </div>
      <Field id="name" label="Name" error={errors.name}>
        <input className="field" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field
        id="bio"
        label="About you"
        error={errors.bio}
        hint={`Shown under your articles and on your author page. ${280 - bio.length} characters left.`}
      >
        <textarea className="field" rows={4} value={bio} onChange={(event) => setBio(event.target.value)} />
      </Field>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-solid" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </button>
        <Link to="/studio" className="btn btn-quiet">
          Your writing
        </Link>
      </div>
    </form>
  );
}

function ProfilePage() {
  const dispatch = useAppDispatch();
  const { data, error, loading, reload } = useApi<Profile>("/me", { auth: true });
  useMeta({ title: "Profile", noindex: true });
  useEffect(() => {
    if (data) dispatch(setProfile(data));
  }, [data, dispatch]);

  return (
    <div className="page max-w-5xl pb-20 pt-10 sm:pt-14">
      <h1 className="title text-5xl sm:text-7xl">Profile</h1>
      {loading && (
        <div className="mt-10">
          <LoadingNote label="Loading your profile" />
          <div className="skeleton h-40 max-w-xl" aria-hidden="true" />
        </div>
      )}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && <ProfileForm key={data.email} profile={data} />}
    </div>
  );
}

export default ProfilePage;
