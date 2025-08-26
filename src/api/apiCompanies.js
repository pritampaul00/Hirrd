import supabaseClient from "@/utils/supabase";

// Fetch Companies
export async function getCompanies(token) {
  const supabase = await supabaseClient(token);
  const { data, error } = await supabase.from("companies").select("*");

  if (error) {
    console.error("Error fetching Companies:", error);
    return null;
  }

  return data;
}

// Add Company
export async function addNewCompany(token, _, companyData) {
  const supabase = await supabaseClient(token);

  if (!companyData.logo || !companyData.logo.name) {
    throw new Error("No logo file provided");
  }

  // ✅ Extract extension from the File object
  const fileExt = companyData.logo.name.split(".").pop();
  const random = Math.floor(Math.random() * 90000);
  const fileName = `logo-${random}-${companyData.name}.${fileExt}`;

  // 1. Upload
  const { error: storageError } = await supabase.storage
    .from("company_logo") // ✅ fixed bucket name
    .upload(fileName, companyData.logo, {
      cacheControl: "3600",
      upsert: false,
    });

  if (storageError) {
    console.error("Storage error:", storageError.message);
    throw new Error("Error uploading Company Logo");
  }

  // 2. Get public URL
  const {
    data: { publicUrl },
  } = supabase.storage.from("company_logo").getPublicUrl(fileName);

  // 3. Insert into DB
  const { data, error } = await supabase
    .from("companies")
    .insert([{ name: companyData.name, logo_url: publicUrl }])
    .select();

  if (error) {
    console.error(error);
    throw new Error("Error submitting Company");
  }

  return data;
}
