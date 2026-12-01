package com.example.tendermanagementapp.model;

import com.google.gson.annotations.SerializedName;

public class UserProfile {
    @SerializedName("fullName")
    private String fullName;

    @SerializedName("company")
    private String company;

    @SerializedName("department")
    private String department;

    @SerializedName("phone")
    private String phone;

    @SerializedName("address")
    private String address;

    @SerializedName("city")
    private String city;

    @SerializedName("region")
    private String region;

    @SerializedName("website")
    private String website;

    @SerializedName("description")
    private String description;

    @SerializedName("registrationCertificate")
    private String registrationCertificate;

    @SerializedName("profileImage")
    private String profileImage;

    public UserProfile(String fullName, String company, String department, String phone, String address) {
        this.fullName = fullName;
        this.company = company;
        this.department = department;
        this.phone = phone;
        this.address = address;
    }

    // Getters and Setters
    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getCompany() {
        return company;
    }

    public void setCompany(String company) {
        this.company = company;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getRegion() {
        return region;
    }

    public void setRegion(String region) {
        this.region = region;
    }

    public String getWebsite() {
        return website;
    }

    public void setWebsite(String website) {
        this.website = website;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getRegistrationCertificate() {
        return registrationCertificate;
    }

    public void setRegistrationCertificate(String registrationCertificate) {
        this.registrationCertificate = registrationCertificate;
    }

    public String getProfileImage() {
        return profileImage;
    }

    public void setProfileImage(String profileImage) {
        this.profileImage = profileImage;
    }
}
