package com.example.tendermanagementapp.api;

import com.example.tendermanagementapp.model.*;
import java.util.Map;
import okhttp3.MultipartBody;
import okhttp3.RequestBody;
import retrofit2.Call;
import retrofit2.http.*;

public interface TenderApiService {

        // --- AUTH ---
        @POST("api/users/login")
        Call<LoginResponse> login(@Body LoginRequest loginRequest);

        @POST("api/users/refresh-token")
        Call<LoginResponse> refreshToken(@Body Map<String, String> body);

        @POST("api/users/register")
        Call<SimpleResponse> register(@Body SignupRequest signupRequest);

        @POST("api/users/forgot-password")
        Call<SimpleResponse> forgotPassword(@Body Map<String, String> body);

        @POST("api/users/verify-otp")
        Call<SimpleResponse> verifyOtp(@Body Map<String, String> body);

        @POST("api/users/reset-password")
        Call<SimpleResponse> resetPassword(@Body Map<String, String> body);

        @PUT("api/users/change-password")
        Call<SimpleResponse> changePassword(@Header("Authorization") String token, @Body Map<String, String> body);

        // --- HEALTH CHECK ---
        @GET("api/health")
        Call<SimpleResponse> healthCheck();

        // --- TENDERS ---
        @GET("api/tenders")
        Call<TenderResponse> getAllTenders();

        @GET("api/tenders/{id}")
        Call<SingleTenderResponse> getTenderById(@Path("id") String tenderId);

        @GET("api/tenders/{id}/documents")
        Call<DocumentListResponse> getTenderDocuments(@Header("Authorization") String token,
                        @Path("id") String tenderId);

        // --- BIDS ---
        @POST("api/bids")
        Call<BidResponse> submitBid(
                        @Header("Authorization") String token,
                        @Body BidRequest bidRequest);

        @GET("api/bids")
        Call<BidsResponse> getUserBids(@Header("Authorization") String token);

        @PUT("api/bids/{id}")
        Call<BidResponse> updateBid(@Header("Authorization") String token, @Path("id") String bidId,
                        @Body BidRequest body);

        @DELETE("api/bids/{id}")
        Call<SimpleResponse> deleteBid(@Header("Authorization") String token, @Path("id") String bidId);

        @PATCH("api/bids/{id}/respond-award")
        Call<SimpleResponse> respondToAward(@Header("Authorization") String token, @Path("id") String bidId,
                        @Body Map<String, String> body);

        // --- PAYMENTS ---
        @GET("api/payments")
        Call<PaymentResponse> getPayments(@Header("Authorization") String token);

        @POST("api/payments")
        Call<SimpleResponse> submitPayment(@Header("Authorization") String token, @Body PaymentRequest request);

        @POST("api/payments/initiate-telebirr")
        Call<TelebirrResponse> initiateTelebirr(@Header("Authorization") String token, @Body TelebirrRequest request);

        @POST("api/mock-telebirr/pay")
        Call<TelebirrResponse> payWithMockTelebirr(@Header("Authorization") String token,
                        @Body TelebirrRequest request);

        @GET("api/payments/telebirr/verify/{transactionId}")
        Call<TelebirrVerifyResponse> verifyTelebirr(@Header("Authorization") String token,
                        @Path("transactionId") String transactionId);

        @GET("api/payments/verify-document-access/{tenderId}")
        Call<DocumentAccessResponse> verifyDocumentAccess(@Header("Authorization") String token,
                        @Path("tenderId") String tenderId);

        // --- COMPLAINTS ---
        @GET("api/complaints")
        Call<ComplaintListResponse> getComplaints(@Header("Authorization") String token);

        @POST("api/complaints")
        Call<SimpleResponse> submitComplaint(@Header("Authorization") String token, @Body ComplaintRequest request);

        @POST("api/feedback")
        Call<SimpleResponse> submitFeedback(@Header("Authorization") String token, @Body FeedbackRequest request);

        // --- NOTIFICATIONS ---
        @GET("api/notifications/unread-count")
        Call<NotificationCountResponse> getUnreadNotificationCount(@Header("Authorization") String token);

        @GET("api/notifications")
        Call<NotificationListResponse> getNotifications(@Header("Authorization") String token);

        @PATCH("api/notifications/{id}/read")
        Call<SimpleResponse> markNotificationAsRead(@Header("Authorization") String token,
                        @Path("id") String notificationId);

        @PATCH("api/notifications/mark-all-read")
        Call<SimpleResponse> markAllNotificationsAsRead(@Header("Authorization") String token);

        // --- DOCUMENT UPLOAD ---
        @Multipart
        @POST("api/documents/upload")
        Call<UploadResponse> uploadDocument(
                        @Header("Authorization") String token,
                        @Part MultipartBody.Part file,
                        @Part("bidderId") RequestBody bidderId,
                        @Part("uploadedBy") RequestBody uploadedBy);

        // --- USER MANAGEMENT ---
        @GET("api/users")
        Call<UserListResponse> getUsers(@Header("Authorization") String token);

        @POST("api/users")
        Call<SimpleResponse> registerEmployee(@Header("Authorization") String token,
                        @Body EmployeeRegistrationRequest request);

        @PATCH("api/users/{id}")
        Call<SimpleResponse> updateUserStatus(@Header("Authorization") String token, @Path("id") String userId,
                        @Body UserStatusUpdate update);

        @PUT("api/users/profile")
        Call<SimpleResponse> updateProfile(@Header("Authorization") String token,
                        @Body java.util.Map<String, Object> body);

        @Multipart
        @POST("api/users/{userId}/profile-image")
        Call<ProfileImageResponse> uploadProfileImage(
                        @Header("Authorization") String token,
                        @Path("userId") String userId,
                        @Part MultipartBody.Part image);
}