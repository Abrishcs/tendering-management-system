/**
 * Database Seeding Script
 * Populates MongoDB with sample data for demonstration
 * Run: node seed-database.js
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Tender = require('./models/Tender');
const Bid = require('./models/Bid');
const Payment = require('./models/Payment');
const Complaint = require('./models/Complaint');
const Document = require('./models/Document');

// Connect to MongoDB
const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/wsutendering';

async function seedDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('✅ Connected to MongoDB');

    // Clear existing data (optional - comment out if you want to keep existing data)
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await Tender.deleteMany({});
    await Bid.deleteMany({});
    await Payment.deleteMany({});
    await Complaint.deleteMany({});
    await Document.deleteMany({});
    console.log('✅ Database cleared');

    // Hash password for all users
    const hashedPassword = await bcrypt.hash('password', 10);

    // 1. Create Admin Users
    console.log('👤 Creating admin users...');
    const admin = await User.create({
      username: 'admin',
      email: 'admin@wsu.edu.et',
      password: hashedPassword,
      role: 'admin',
      status: 'active',
      profile: {
        fullName: 'System Administrator',
        company: 'Wolaita Sodo University',
        department: 'IT Department',
        phone: '+251911234567',
        address: 'WSU Main Campus',
        city: 'Sodo',
        region: 'SNNPR'
      }
    });
    console.log('✅ Admin created:', admin.email);

    // 2. Create Purchasing Officer
    const purchasingOfficer = await User.create({
      username: 'purchase',
      email: 'purchase@wsu.edu.et',
      password: hashedPassword,
      role: 'purchasing_officer',
      status: 'active',
      profile: {
        fullName: 'Alemayehu Bekele',
        company: 'Wolaita Sodo University',
        department: 'Procurement Office',
        phone: '+251912345678',
        address: 'WSU Main Campus',
        city: 'Sodo',
        region: 'SNNPR'
      }
    });
    console.log('✅ Purchasing Officer created:', purchasingOfficer.email);

    // 3. Create Finance Officer
    const financeOfficer = await User.create({
      username: 'finance',
      email: 'finance@wsu.edu.et',
      password: hashedPassword,
      role: 'finance_officer',
      status: 'active',
      profile: {
        fullName: 'Mulugeta Tadesse',
        company: 'Wolaita Sodo University',
        department: 'Finance Department',
        phone: '+251912345679',
        address: 'WSU Main Campus',
        city: 'Sodo',
        region: 'SNNPR'
      }
    });
    console.log('✅ Finance Officer created:', financeOfficer.email);

    // 4. Create Tender Committee Member
    const committeeMember = await User.create({
      username: 'committee',
      email: 'committee@wsu.edu.et',
      password: hashedPassword,
      role: 'tender_committee',
      status: 'active',
      profile: {
        fullName: 'Dr. Yonas Alemayehu',
        company: 'Wolaita Sodo University',
        department: 'Procurement Committee',
        phone: '+251912345680',
        address: 'WSU Main Campus',
        city: 'Sodo',
        region: 'SNNPR'
      }
    });
    console.log('✅ Committee Member created:', committeeMember.email);

    // 5. Create Technical Evaluator
    const technicalEvaluator = await User.create({
      username: 'technical',
      email: 'technical@wsu.edu.et',
      password: hashedPassword,
      role: 'technical_evaluator',
      status: 'active',
      profile: {
        fullName: 'Eng. Tewodros Mekonnen',
        company: 'Wolaita Sodo University',
        department: 'Technical Department',
        phone: '+251912345681',
        address: 'WSU Main Campus',
        city: 'Sodo',
        region: 'SNNPR'
      }
    });
    console.log('✅ Technical Evaluator created:', technicalEvaluator.email);

    // 6. Create Sample Bidders
    console.log('🏢 Creating sample bidders...');
    const bidders = await User.insertMany([
      {
        username: 'bidder1',
        email: 'bidder1@company.com',
        password: hashedPassword,
        role: 'bidder',
        status: 'approved',
        profile: {
          fullName: 'John Doe',
          company: 'ABC Supplies Ltd',
          department: 'External Vendor',
          phone: '+251911111111',
          address: 'Bole Road',
          city: 'Addis Ababa',
          region: 'Addis Ababa',
          website: 'https://abcsupplies.com',
          description: 'Leading supplier of office equipment and supplies'
        }
      },
      {
        username: 'bidder2',
        email: 'bidder2@company.com',
        password: hashedPassword,
        role: 'bidder',
        status: 'approved',
        profile: {
          fullName: 'Sarah Johnson',
          company: 'Tech Solutions Inc',
          department: 'External Vendor',
          phone: '+251922222222',
          address: 'Mexico Square',
          city: 'Addis Ababa',
          region: 'Addis Ababa',
          website: 'https://techsolutions.com',
          description: 'IT equipment and software solutions provider'
        }
      },
      {
        username: 'bidder3',
        email: 'bidder3@company.com',
        password: hashedPassword,
        role: 'bidder',
        status: 'approved',
        profile: {
          fullName: 'Michael Bekele',
          company: 'Construction Plus',
          department: 'External Vendor',
          phone: '+251933333333',
          address: 'Cazanchis',
          city: 'Addis Ababa',
          region: 'Addis Ababa',
          website: 'https://constructionplus.com',
          description: 'Construction materials and services'
        }
      },
      {
        username: 'bidder4',
        email: 'bidder4@company.com',
        password: hashedPassword,
        role: 'bidder',
        status: 'pending',
        profile: {
          fullName: 'Alemitu Tesfaye',
          company: 'New Vendor Co',
          department: 'External Vendor',
          phone: '+251944444444',
          address: 'Piassa',
          city: 'Addis Ababa',
          region: 'Addis Ababa',
          description: 'New vendor awaiting approval'
        }
      }
    ]);
    console.log(`✅ Created ${bidders.length} bidders`);

    // 7. Create Sample Tenders
    console.log('📋 Creating sample tenders...');
    const now = new Date();
    const tenders = await Tender.insertMany([
      {
        title: 'Supply of Office Furniture and Equipment',
        description: 'Procurement of office desks, chairs, filing cabinets, and computer tables for the new administration building.',
        category: 'Goods Supply',
        openingDate: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
        closingDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
        budget: 2500000,
        status: 'open',
        documents: [
          {
            name: 'Tender Document.pdf',
            type: 'application/pdf',
            size: '2.5 MB',
            url: 'https://example.com/tender-doc-1.pdf',
            uploadDate: new Date().toISOString(),
            uploadedBy: 'Alemayehu Bekele'
          }
        ]
      },
      {
        title: 'IT Equipment and Network Infrastructure',
        description: 'Supply and installation of computer systems, servers, network equipment, and related IT infrastructure for the computer lab.',
        category: 'IT Services',
        openingDate: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        closingDate: new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000), // 21 days from now
        budget: 5000000,
        status: 'open',
        documents: [
          {
            name: 'Technical Specifications.pdf',
            type: 'application/pdf',
            size: '3.2 MB',
            url: 'https://example.com/tender-doc-2.pdf',
            uploadDate: new Date().toISOString(),
            uploadedBy: 'Alemayehu Bekele'
          }
        ]
      },
      {
        title: 'Construction of Library Extension',
        description: 'Construction of a two-story library extension building including electrical, plumbing, and finishing works.',
        category: 'Construction',
        openingDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        closingDate: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000), // 1 day ago (closed)
        budget: 15000000,
        status: 'closed',
        documents: [
          {
            name: 'Architectural Drawings.pdf',
            type: 'application/pdf',
            size: '5.8 MB',
            url: 'https://example.com/tender-doc-3.pdf',
            uploadDate: new Date().toISOString(),
            uploadedBy: 'Alemayehu Bekele'
          }
        ]
      },
      {
        title: 'Supply of Laboratory Equipment',
        description: 'Procurement of scientific laboratory equipment including microscopes, test tubes, chemicals, and safety equipment.',
        category: 'Goods Supply',
        openingDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        closingDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        budget: 3200000,
        status: 'published',
        documents: []
      }
    ]);
    console.log(`✅ Created ${tenders.length} tenders`);

    // 8. Create Sample Bids
    console.log('💼 Creating sample bids...');
    const bids = await Bid.insertMany([
      {
        tender: tenders[0]._id,
        bidderId: bidders[0]._id,
        bidderName: 'John Doe',
        proposedAmount: 2400000,
        status: 'submitted',
        submittedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)
      },
      {
        tender: tenders[0]._id,
        bidderId: bidders[1]._id,
        bidderName: 'Sarah Johnson',
        proposedAmount: 2450000,
        status: 'submitted',
        submittedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        tender: tenders[1]._id,
        bidderId: bidders[1]._id,
        bidderName: 'Sarah Johnson',
        proposedAmount: 4800000,
        status: 'submitted',
        submittedAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)
      }
    ]);
    console.log(`✅ Created ${bids.length} bids`);

    // 9. Create Sample Payments
    console.log('💳 Creating sample payments...');
    const payments = await Payment.insertMany([
      {
        bidderId: bidders[0]._id.toString(),
        bidderEmail: bidders[0].email,
        bidderName: 'John Doe',
        amount: 50,
        purpose: 'document_download_fee',
        tenderId: tenders[0]._id.toString(),
        paymentMethod: 'chapa',
        description: 'Document download fee for tender: Supply of Office Furniture',
        status: 'approved',
        transactionId: 'CHAPA-TXN-001',
        processedAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000)
      },
      {
        bidderId: bidders[1]._id.toString(),
        bidderEmail: bidders[1].email,
        bidderName: 'Sarah Johnson',
        amount: 50,
        purpose: 'document_download_fee',
        tenderId: tenders[1]._id.toString(),
        paymentMethod: 'telebirr',
        description: 'Document download fee for tender: IT Equipment',
        status: 'pending',
        transactionId: 'TELEBIRR-TXN-002',
        submittedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        bidderId: bidders[0]._id.toString(),
        bidderEmail: bidders[0].email,
        bidderName: 'John Doe',
        amount: 5000,
        purpose: 'tender_fee',
        tenderId: tenders[0]._id.toString(),
        paymentMethod: 'bank_transfer',
        description: 'Tender participation fee',
        status: 'approved',
        transactionId: 'BANK-TXN-003',
        processedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000)
      }
    ]);
    console.log(`✅ Created ${payments.length} payments`);

    // 10. Create Sample Complaints
    console.log('📢 Creating sample complaints...');
    const complaints = await Complaint.insertMany([
      {
        bidderId: bidders[0]._id.toString(),
        bidderEmail: bidders[0].email,
        bidderName: 'John Doe',
        tenderId: tenders[0]._id.toString(),
        subject: 'Clarification on Tender Requirements',
        description: 'I need clarification on the specifications for office chairs mentioned in the tender document.',
        status: 'pending',
        submittedAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000)
      },
      {
        bidderId: bidders[1]._id.toString(),
        bidderEmail: bidders[1].email,
        bidderName: 'Sarah Johnson',
        tenderId: tenders[1]._id.toString(),
        subject: 'Request for Extension',
        description: 'Due to technical requirements, I request a 5-day extension for bid submission.',
        status: 'under_review',
        submittedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
      }
    ]);
    console.log(`✅ Created ${complaints.length} complaints`);

    // 11. Create Sample Documents (locked for payment)
    console.log('📄 Creating sample documents...');
    const documents = await Document.insertMany([
      {
        tenderId: tenders[0]._id,
        bidderId: null, // Public document uploaded by officer
        name: 'Tender Document - Office Furniture.pdf',
        type: 'application/pdf',
        size: 2560000,
        url: 'https://example.com/tender-doc-1.pdf',
        description: 'Complete tender document with specifications',
        uploadedBy: 'Alemayehu Bekele',
        isLocked: true,
        accessFee: 50
      },
      {
        tenderId: tenders[1]._id,
        bidderId: null,
        name: 'Technical Specifications - IT Equipment.pdf',
        type: 'application/pdf',
        size: 3200000,
        url: 'https://example.com/tender-doc-2.pdf',
        description: 'Detailed technical specifications',
        uploadedBy: 'Alemayehu Bekele',
        isLocked: true,
        accessFee: 50
      },
      {
        tenderId: tenders[0]._id,
        bidderId: bidders[0]._id, // Private bidder document
        name: 'Technical Proposal - ABC Supplies.pdf',
        type: 'application/pdf',
        size: 1800000,
        url: 'https://example.com/bidder-proposal-1.pdf',
        description: 'Technical proposal from bidder',
        uploadedBy: 'John Doe',
        isLocked: false,
        accessFee: 0
      }
    ]);
    console.log(`✅ Created ${documents.length} documents`);

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log(`   - Users: ${await User.countDocuments()}`);
    console.log(`   - Tenders: ${await Tender.countDocuments()}`);
    console.log(`   - Bids: ${await Bid.countDocuments()}`);
    console.log(`   - Payments: ${await Payment.countDocuments()}`);
    console.log(`   - Complaints: ${await Complaint.countDocuments()}`);
    console.log(`   - Documents: ${await Document.countDocuments()}`);
    console.log('\n🔑 Default login credentials (all use password: "password"):');
    console.log('   - Admin: admin@wsu.edu.et');
    console.log('   - Purchasing Officer: purchase@wsu.edu.et');
    console.log('   - Finance Officer: finance@wsu.edu.et');
    console.log('   - Committee: committee@wsu.edu.et');
    console.log('   - Technical: technical@wsu.edu.et');
    console.log('   - Bidder 1: bidder1@company.com');
    console.log('   - Bidder 2: bidder2@company.com');
    console.log('   - Bidder 3: bidder3@company.com');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seeding script
seedDatabase();

