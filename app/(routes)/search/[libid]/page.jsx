"use client";
import { supabase } from "@/services/supabase";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import Header from "./_components/Header";
import DisplayResult from "./_components/DisplayResult";

function SearchQueryResult() {
  const { libid } = useParams();
  const [searchInputRecord, setSearchInputRecord] = useState();

  useEffect(() => {
    GetSearchQueryRecord();
  }, []);

  const GetSearchQueryRecord = async () => {
    let { data: Library, error } = await supabase
      .from("Library")
      .select("*")
      .eq("libid", libid);

    console.log("libid from URL:", libid); // ✅ Add this
    console.log("Library record:", Library[0]); // ✅ Add this
    setSearchInputRecord(Library[0]);
  };
  return (
    <div>
      <Header searchInputRecord={searchInputRecord} />
      <div className="px-10 md:px-20 lg:px-36 xl:px-56 mt-4">
        <DisplayResult searchInputRecord={searchInputRecord} />
      </div>
    </div>
  );
}

export default SearchQueryResult;
