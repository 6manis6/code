"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { CUSTOM_DEFAULTS, Custom } from "@/lib/custom";

export function useCustom(): Custom {
  const [custom, setCustom] = useState(CUSTOM_DEFAULTS);
  useEffect(() => {
    axios
      .get("/api/settings")
      .then((res) => setCustom(res.data.data))
      .catch(() => setCustom({ ...CUSTOM_DEFAULTS })); // the defaults keep the shop usable
  }, []);
  return custom;
}
