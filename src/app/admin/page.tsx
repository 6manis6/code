"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import axios from "axios";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await axios.post("/api/admin/login", { username, password });
      // the pages read this flag; the real check is the server's session cookie
      localStorage.setItem("adminAuth", "true");
      toast.success("Login successful!");
      router.push("/admin/dashboard");
    } catch (error) {
      toast.error(
        (axios.isAxiosError(error) && error.response?.data?.error) || "Login failed",
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="bg-white p-5 sm:p-8 border border-neutral-200 w-full max-w-md">
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-6 text-gray-800">
          Admin Login
        </h1>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 border focus:outline-none focus:ring-2 focus:ring-neutral-900"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border focus:outline-none focus:ring-2 focus:ring-neutral-900"
              required
            />
          </div>
          <button
            type="submit"
            className="w-full bg-neutral-900 hover:bg-neutral-700 text-white font-semibold py-2 px-4 transition-colors"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
}
