package com.example.tendermanagementapp.network;

import com.example.tendermanagementapp.model.BidRequest;
import com.example.tendermanagementapp.model.BidResponse;
import com.example.tendermanagementapp.model.BidsResponse;
import com.example.tendermanagementapp.model.LoginRequest;
import com.example.tendermanagementapp.model.LoginResponse;
import com.example.tendermanagementapp.model.MyBidsResponse;
import com.example.tendermanagementapp.model.SimpleResponse;
import com.example.tendermanagementapp.model.Tender;
import com.example.tendermanagementapp.model.TenderResponse;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.Header;
import retrofit2.http.POST;
import retrofit2.http.PUT;
import retrofit2.http.Path;

public interface TenderApiService {

    // --- AUTH ---
    @POST("api/users/login")
    Call<LoginResponse> login(@Body LoginRequest loginRequest);

    // --- TENDERS ---
    @GET("api/tenders")
    Call<TenderResponse> getAllTenders();

    @GET("api/tenders/{id}")
    Call<Tender> getTenderById(@Path("id") String tenderId);

    // --- BIDS ---
    @POST("api/bids")
    Call<BidResponse> submitBid(
            @Header("Authorization") String token,
            @Body BidRequest bidRequest
    );

    @GET("api/bids/my-bids")
    Call<BidsResponse> getUserBids(@Header("Authorization") String token);

    @PUT("api/bids/{id}")
    Call<BidResponse> updateBid(@Header("Authorization") String token, @Path("id") String bidId, @Body BidRequest body);

    @DELETE("api/bids/{id}")
    Call<SimpleResponse> deleteBid(@Header("Authorization") String token, @Path("id") String bidId);
}