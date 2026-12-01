package com.example.tendermanagementapp.model;

import java.io.Serializable;

public class TenderDocument implements Serializable {
    private String name;
    private String type;
    private String size;
    private String url;
    private String uploadDate;
    private String uploadedBy;
    private boolean locked;
    private String lockMessage;

    public String getName() {
        return name;
    }

    public String getType() {
        return type;
    }

    public String getSize() {
        return size;
    }

    public String getUrl() {
        return url;
    }

    public String getUploadDate() {
        return uploadDate;
    }

    public String getUploadedBy() {
        return uploadedBy;
    }

    public boolean isLocked() {
        return locked;
    }

    public String getLockMessage() {
        return lockMessage;
    }
}
