import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProfileProvider } from "./profileContext";
import { useProfile } from "./useProfile";

const m = vi.hoisted(() => {
  const fetchSingle = vi.fn();
  const insertSingle = vi.fn();
  const insertSelect = vi.fn<(columns: string) => { single: typeof insertSingle }>(() => ({ single: insertSingle }));
  const insert = vi.fn<(row: Record<string, unknown>) => { select: typeof insertSelect }>(() => ({ select: insertSelect }));
  const select = vi.fn(() => ({ eq: () => ({ single: fetchSingle }) }));
  const getSession = vi.fn();
  const getUser = vi.fn();
  return { fetchSingle, insertSingle, insertSelect, insert, select, getSession, getUser };
});

vi.mock("@/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: m.getSession,
      getUser: m.getUser,
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    from: () => ({ select: m.select, insert: m.insert }),
  },
}));

function Who() {
  const { profile, loading, error } = useProfile();
  if (loading) return <p>loading</p>;
  if (error) return <p role="alert">{error}</p>;
  return <p>{profile?.displayname ?? "nobody"}</p>;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ProfileProvider", () => {
  it("makes the missing profile from what sign-up saved, asking only for columns that exist", async () => {
    m.getSession.mockResolvedValue({ data: { session: { access_token: "t" } }, error: null });
    m.getUser.mockResolvedValue({
      data: {
        user: {
          id: "u1",
          email: "r@example.com",
          user_metadata: { username: " RohanS ", displayname: "Rohan" },
        },
      },
      error: null,
    });
    m.fetchSingle.mockResolvedValue({ data: null, error: { code: "PGRST116" } });
    m.insertSingle.mockResolvedValue({
      data: {
        id: "u1",
        username: "rohans",
        avatar: null,
        banner: null,
        bio: null,
        displayname: "Rohan",
        created_at: "2026-12-05T00:00:00Z",
      },
      error: null,
    });

    render(
      <ProfileProvider>
        <Who />
      </ProfileProvider>,
    );

    expect(await screen.findByText("Rohan")).toBeTruthy();
    expect(m.insert).toHaveBeenCalledWith({ id: "u1", displayname: "Rohan", username: "rohans" });

    const columns = m.insertSelect.mock.calls[0]?.[0];
    expect(columns).toContain("displayname");
    expect(columns).not.toContain("followers");
    expect(columns).not.toContain("following");
  });
});
