import { baseApi } from "../baseApi";

const authHeaders = () => ({
  Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
});

const accessRequestApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // status: "pending" (includes requests being approved) | "history"
    getAccessRequests: builder.query({
      query: ({ status = "pending", page = 1, limit = 10 } = {}) => ({
        url: `/access-requests?status=${encodeURIComponent(status)}&page=${page}&limit=${limit}`,
        method: "GET",
        headers: authHeaders(),
      }),
      providesTags: ["accessRequest"],
    }),
    getPendingAccessRequestCount: builder.query({
      query: () => ({
        url: "/access-requests/pending-count",
        method: "GET",
        headers: authHeaders(),
      }),
      providesTags: ["accessRequest"],
    }),
    approveAccessRequest: builder.mutation({
      query: ({ id, data }) => ({
        url: `/access-requests/${id}/approve`,
        method: "POST",
        body: data,
        headers: authHeaders(),
      }),
      // A new employee now exists, so the employee list must refresh too.
      invalidatesTags: ["accessRequest", "employee"],
    }),
    rejectAccessRequest: builder.mutation({
      query: ({ id, data }) => ({
        url: `/access-requests/${id}/reject`,
        method: "POST",
        body: data,
        headers: authHeaders(),
      }),
      invalidatesTags: ["accessRequest"],
    }),
    getAccessRequestBlocks: builder.query({
      query: ({ page = 1, limit = 10 } = {}) => ({
        url: `/access-requests/blocks?page=${page}&limit=${limit}`,
        method: "GET",
        headers: authHeaders(),
      }),
      providesTags: ["accessRequest"],
    }),
    blockAccessRequestEmail: builder.mutation({
      query: (data) => ({
        url: "/access-requests/blocks",
        method: "POST",
        body: data,
        headers: authHeaders(),
      }),
      invalidatesTags: ["accessRequest"],
    }),
    unblockAccessRequestEmail: builder.mutation({
      query: (id) => ({
        url: `/access-requests/blocks/${id}`,
        method: "DELETE",
        headers: authHeaders(),
      }),
      invalidatesTags: ["accessRequest"],
    }),
  }),
});

export const {
  useGetAccessRequestsQuery,
  useGetPendingAccessRequestCountQuery,
  useApproveAccessRequestMutation,
  useRejectAccessRequestMutation,
  useGetAccessRequestBlocksQuery,
  useBlockAccessRequestEmailMutation,
  useUnblockAccessRequestEmailMutation,
} = accessRequestApi;

/** The backend's message for a failed call, or a fallback. */
export const accessRequestErrorMessage = (error, fallback) =>
  error?.data?.message || fallback;
