# Payment & Notification Architecture

## Payment Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    BIDDER PAYMENT JOURNEY                        │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────┐
│ Tender Details   │
│  Activity        │
└────────┬─────────┘
         │ Click "View Documents"
         ▼
┌──────────────────┐      ┌─────────────────────────┐
│ Document List    │──────│ Payment Required?       │
│  Activity        │      │ verifyDocumentAccess()  │
└────────┬─────────┘      └────────────┬────────────┘
         │                              │
         │ hasAccess = false            │ hasAccess = true
         ▼                              ▼
┌──────────────────┐              ┌──────────────┐
│ Show Payment     │              │ Show Docs    │
│  Banner          │              │ (Unlocked)   │
└────────┬─────────┘              └──────────────┘
         │ Click "Pay Now"
         ▼
┌──────────────────┐
│ Payment          │
│  Activity        │
└────────┬─────────┘
         │ Click "Make New Payment"
         ▼
┌──────────────────┐      ┌─────────────────────────┐
│ Payment Dialog   │─────▶│ Option 1: Manual        │
│  (Material)      │      │ • Upload Receipt        │
└────────┬─────────┘      │ • Submit for Approval   │
         │                └─────────────────────────┘
         │                ┌─────────────────────────┐
         └───────────────▶│ Option 2: Telebirr      │
                          │ • Redirect to Gateway   │
                          │ • Auto-verification     │
                          └─────────────────────────┘
                                    │
                                    ▼
                          ┌─────────────────────────┐
                          │ Backend Processes       │
                          │ • Create Payment Record │
                          │ • Status: Pending       │
                          └────────────┬────────────┘
                                       │
                          ┌────────────▼────────────┐
                          │ Finance Officer         │
                          │ Approves (Web Dashboard)│
                          └────────────┬────────────┘
                                       │
                                       ▼
                          ┌─────────────────────────┐
                          │ Status: Approved        │
                          │ Send Notification       │
                          └────────────┬────────────┘
                                       │
                                       ▼
                          ┌─────────────────────────┐
                          │ Documents Unlocked ✅   │
                          │ Bidder Can Download     │
                          └─────────────────────────┘
```

---

## Notification Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                  NOTIFICATION SYSTEM FLOW                        │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                      TRIGGER EVENTS                          │
├──────────────────────────────────────────────────────────────┤
│ • Tender Published        (Backend: Create Notification)     │
│ • Bid Submitted           (Backend: Create Notification)     │
│ • Payment Approved        (Backend: Create Notification)     │
│ • Payment Rejected        (Backend: Create Notification)     │
│ • Tender Awarded          (Backend: Create Notification)     │
│ • Complaint Update        (Backend: Create Notification)     │
└────────────────────────────┬─────────────────────────────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │ MongoDB Notification │
                  │ Collection           │
                  │ • userId             │
                  │ • title              │
                  │ • message            │
                  │ • type               │
                  │ • read: false        │
                  │ • createdAt          │
                  └──────────┬───────────┘
                             │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│ Web Dashboard  │  │ Android App    │  │ Future: Push   │
│ Bell Icon      │  │ Bell Icon      │  │ Notification   │
│ (Real-time)    │  │ (Polling)      │  │ (Firebase)     │
└────────────────┘  └────────┬───────┘  └────────────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │ BidderDashboard      │
                  │ • Load Unread Count  │
                  │ • Show Badge         │
                  │ • onClick → Activity │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │ NotificationsActivity│
                  │ • Fetch All          │
                  │ • Display List       │
                  │ • Click → Mark Read  │
                  └──────────┬───────────┘
                             │
                             ▼
                  ┌──────────────────────┐
                  │ NotificationAdapter  │
                  │ • Show Icon by Type  │
                  │ • Color by Type      │
                  │ • Unread Indicator   │
                  │ • Time Ago Format    │
                  └──────────────────────┘
```

---

## File Upload Flow Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    BID SUBMISSION FLOW                           │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────┐
│ SubmitBid        │
│  Activity        │
└────────┬─────────┘
         │ Select Files (4 Required)
         ▼
┌─────────────────────────────────────────────────────┐
│ File Selection (PDF Only)                           │
│ • Technical Proposal      → technicalUri            │
│ • Financial Proposal      → financialUri            │
│ • Registration Certificate → registrationUri        │
│ • Tax Clearance           → taxUri                  │
└────────────────────┬────────────────────────────────┘
                     │ Visual Confirmation: ✅
                     ▼
            ┌────────────────┐
            │ Click Submit   │
            └────────┬───────┘
                     │ validateForm()
                     ▼
            ┌────────────────────────────┐
            │ Sequential Upload Process   │
            └────────┬───────────────────┘
                     │
      ┌──────────────┼──────────────┬──────────────┐
      │              │              │              │
      ▼              ▼              ▼              ▼
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│ Upload 1 │  │ Upload 2 │  │ Upload 3 │  │ Upload 4 │
│Technical │─▶│Financial │─▶│  Reg.    │─▶│   Tax    │
└────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘
     │             │             │             │
     │ POST /api/documents/upload              │
     │ Multipart: file, bidderId, uploadedBy   │
     │                                          │
     └──────────────┬──────────────────────────┘
                    │ All URLs Collected
                    ▼
         ┌────────────────────────┐
         │ Build BidRequest       │
         │ • tender               │
         │ • proposedAmount       │
         │ • deliveryTime         │
         │ • warranty             │
         │ • paymentTerms         │
         │ • proposalDocument     │
         │ • documents: [         │
         │     {name, url, type}, │
         │     {name, url, type}, │
         │     {name, url, type}, │
         │     {name, url, type}  │
         │   ]                    │
         └────────┬───────────────┘
                  │
                  ▼
         ┌────────────────────────┐
         │ POST /api/bids         │
         │ Submit Complete Bid    │
         └────────┬───────────────┘
                  │
                  ▼
         ┌────────────────────────┐
         │ Success ✅             │
         │ • Show Toast           │
         │ • Navigate to My Bids  │
         └────────────────────────┘
```

---

## Data Flow: Payment Verification

```
Android App                 Backend API              MongoDB
─────────────              ────────────              ────────

1. Click "View Documents"
   │
   ├─▶ GET /api/payments/verify-document-access/:tenderId
   │   Authorization: Bearer {token}
   │                         │
   │                         ├─▶ Find Payment where:
   │                         │   • userId = req.user._id
   │                         │   • tenderId = :tenderId
   │                         │   • purpose = 'document_download_fee'
   │                         │   • status = 'approved'
   │                         │
   │   ◀─────────────────────┤
   │   {
   │     hasAccess: true/false,
   │     requiresPayment: true/false,
   │     amount: 50,
   │     pendingPayment: {...} or null
   │   }
   │
   ▼
2. Decision Tree:
   IF hasAccess = true
      → Show Documents (unlocked)
   ELSE IF pendingPayment exists
      → Show "Payment Pending Approval" banner
   ELSE
      → Show "Pay Now" button
```

---

## Class Hierarchy

### Activities
```
AppCompatActivity
│
├─ PaymentActivity
│  ├─ uses: PaymentAdapter
│  ├─ dialog: dialog_make_payment.xml
│  └─ API: TenderApiService
│
├─ DocumentListActivity
│  ├─ uses: DocumentAdapter
│  └─ checks: verifyDocumentAccess()
│
├─ NotificationsActivity
│  ├─ uses: NotificationAdapter
│  └─ API: getNotifications()
│
└─ SubmitBidActivity
   ├─ File Picker Integration
   ├─ Sequential Upload Logic
   └─ API: uploadDocument(), submitBid()
```

### Adapters
```
RecyclerView.Adapter
│
├─ PaymentAdapter
│  └─ ViewHolder: item_payment.xml
│
├─ DocumentAdapter
│  └─ ViewHolder: item_document.xml
│
└─ NotificationAdapter
   └─ ViewHolder: item_notification.xml
```

### Models
```
Payment Models
├─ Payment
├─ PaymentRequest
├─ PaymentResponse
├─ TelebirrRequest
├─ TelebirrResponse
├─ TelebirrVerifyResponse
└─ DocumentAccessResponse

Notification Models
├─ Notification
├─ NotificationListResponse
└─ NotificationCountResponse

Document Models
├─ TenderDocument
├─ DocumentListResponse
└─ UploadResponse

Bid Models
├─ BidRequest
│  └─ BidRequest.BidDocument
└─ BidResponse
```

---

## API Service Interface

```java
public interface TenderApiService {
    // Payment APIs
    @GET("api/payments")
    Call<PaymentResponse> getPayments(@Header("Authorization") String token);
    
    @POST("api/payments")
    Call<SimpleResponse> submitPayment(@Header("Authorization") String token, 
                                       @Body PaymentRequest request);
    
    @POST("api/payments/initiate-telebirr")
    Call<TelebirrResponse> initiateTelebirr(@Header("Authorization") String token,
                                            @Body TelebirrRequest request);
    
    @GET("api/payments/telebirr/verify/{transactionId}")
    Call<TelebirrVerifyResponse> verifyTelebirr(@Header("Authorization") String token,
                                                @Path("transactionId") String txId);
    
    @GET("api/payments/verify-document-access/{tenderId}")
    Call<DocumentAccessResponse> verifyDocumentAccess(@Header("Authorization") String token,
                                                      @Path("tenderId") String tenderId);
    
    // Notification APIs
    @GET("api/notifications")
    Call<NotificationListResponse> getNotifications(@Header("Authorization") String token);
    
    @GET("api/notifications/unread-count")
    Call<NotificationCountResponse> getUnreadNotificationCount(@Header("Authorization") String token);
    
    @PATCH("api/notifications/{id}/read")
    Call<SimpleResponse> markNotificationAsRead(@Header("Authorization") String token,
                                               @Path("id") String notificationId);
    
    @PATCH("api/notifications/mark-all-read")
    Call<SimpleResponse> markAllNotificationsAsRead(@Header("Authorization") String token);
    
    // Document APIs
    @GET("api/tenders/{id}/documents")
    Call<DocumentListResponse> getTenderDocuments(@Header("Authorization") String token,
                                                  @Path("id") String tenderId);
    
    @Multipart
    @POST("api/documents/upload")
    Call<UploadResponse> uploadDocument(@Header("Authorization") String token,
                                       @Part MultipartBody.Part file,
                                       @Part("bidderId") RequestBody bidderId,
                                       @Part("uploadedBy") RequestBody uploadedBy);
}
```

---

## State Management

### Payment States
```
┌─────────────────┐
│   No Payment    │ Initial State
└────────┬────────┘
         │ submitPayment()
         ▼
┌─────────────────┐
│    Pending      │ Waiting for Finance Officer
└────────┬────────┘
         │ Finance Action
         ├─────────────┐
         ▼             ▼
┌─────────────┐ ┌─────────────┐
│  Approved   │ │  Rejected   │
└─────────────┘ └─────────────┘
    ✅ Success      ❌ Failed
```

### Notification Read State
```
┌─────────────────┐
│  Unread (New)   │ • Gold Dot Visible
│  read: false    │ • Bold Title
└────────┬────────┘
         │ Click notification
         ▼
┌─────────────────┐
│   Read          │ • No Dot
│  read: true     │ • Gray Text
└─────────────────┘
```

---

## Error Handling Strategy

### Network Errors
```
try {
    ApiCall
} catch (IOException) {
    → "Connection failed. Check network."
} catch (Exception) {
    → "Error: " + e.getMessage()
}
```

### Payment Errors
```
IF response.code() == 400
    → "Invalid payment details"
ELSE IF response.code() == 401
    → "Session expired. Please login."
ELSE IF response.code() == 403
    → "Payment not allowed for this tender"
ELSE IF response.code() == 500
    → "Server error. Try again later."
```

### File Upload Errors
```
IF file == null
    → "Please select a file"
IF file.size > MAX_SIZE
    → "File too large. Max 10MB"
IF !file.type.equals("pdf")
    → "Only PDF files allowed"
```

---

**Diagram Legend:**
- `→` : User action / Flow direction
- `┌─┐` : Component / Screen
- `│` : Data connection
- `▼` : Downward flow
- `✅` : Success state
- `❌` : Error state
