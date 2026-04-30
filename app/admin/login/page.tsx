import LoginForm from "./LoginForm";

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-xl bg-white p-6 shadow">
        <h1 className="text-xl font-semibold text-slate-900">Admin sign in</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter the admin password to view submissions and download the Excel export.
        </p>
        <LoginForm />
      </div>
    </div>
  );
}
