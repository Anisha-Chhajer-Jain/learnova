import React from "react";
import { Redirect } from "expo-router";

// Root entry point redirects authenticated users to the home tab
export default function Index() {
  return <Redirect href="/home" />;
}
