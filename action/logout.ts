"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function logout() {
  try {
    const cookieStore = await cookies();
    
    // Check if the cookie exists before trying to delete it
    if (cookieStore.has("auth_token")) {
      cookieStore.delete("auth_token");
      console.log("Auth token cookie deleted successfully");
    } else {
      console.log("No auth_token cookie found - might already be deleted");
    }
    
    // Also try to delete any other potential auth cookies
    const authCookies = ["token", "session", "userToken"];
    authCookies.forEach(cookieName => {
      if (cookieStore.has(cookieName)) {
        cookieStore.delete(cookieName);
        console.log(`Deleted ${cookieName} cookie`);
      }
    });

  } catch (error) {
    console.error("Error during logout:", error);
    // Don't throw an error that shows to users, just log it
    // The redirect should still happen
  }

  // Always redirect, even if there was an error
  redirect("/");
}