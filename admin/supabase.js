/**
 * Supabase Configuration & Client Initialization - Admin Panel
 * 
 * TO SET UP YOUR BACKEND:
 * 1. Create a project on https://supabase.com
 * 2. Go to Project Settings -> API.
 * 3. Copy the "Project URL" and paste it into SUPABASE_URL below.
 * 4. Copy the "anon public" API key and paste it into SUPABASE_ANON_KEY below.
 * 
 * Note: These values should be the same as the ones in the root 'js/supabase.js' file.
 */

const SUPABASE_URL = "https://vdjopfvyjaxtwjkunmkx.supabase.co"; // <-- PASTE YOUR SUPABASE URL HERE
const SUPABASE_ANON_KEY = "sb_publishable_EPOa09sfZPxhPjJnZKhIFA_-13eGvyB"; // <-- PASTE YOUR SUPABASE ANON/PUBLIC KEY HERE

// Initialize the Supabase Client
let supabaseClient = null;

if (typeof supabase !== 'undefined') {
    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } else {
        console.warn(
            "Supabase credentials are empty. Please replace SUPABASE_URL and SUPABASE_ANON_KEY in 'admin/supabase.js' to enable the Admin Panel."
        );
    }
} else {
    console.error(
        "Supabase JS library is not loaded. Please ensure the CDN script is included in dashboard.html/login.html."
    );
}
