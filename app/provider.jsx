"use client";
import React, { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { supabase } from "@/services/supabase";
import { UserDetailContext } from "@/context/UserDetailContext";

function Provider({ children }) {
  const { user } = useUser();
  const [userDetail, setUserDetail] = useState(null);

  useEffect(() => {
    user && CreateNewUser();
  }, [user]);

  const CreateNewUser = async () => {
    let { data: Users } = await supabase
      .from("Users")
      .select("*")
      .eq("email", user?.primaryEmailAddress?.emailAddress);
    if (Users && Users.length === 0) {
      const { data } = await supabase
        .from("Users")
        .insert([
          {
            name: user?.fullName,
            email: user?.primaryEmailAddress?.emailAddress,
          },
        ])
        .select();
      setUserDetail(data[0]);
      return;
    }
    setUserDetail(Users[0]);
  };

  return (
    <UserDetailContext.Provider value={{ userDetail, setUserDetail }}>
      <div className="w-full">{children}</div>
    </UserDetailContext.Provider>
  );
}

export default Provider;
