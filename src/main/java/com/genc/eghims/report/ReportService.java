package com.genc.eghims.report;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.List;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.genc.eghims.employee.EmployeeEntity;
import com.genc.eghims.employee.EmployeeService;
import com.genc.eghims.enrollment.EnrollmentService;
import com.genc.eghims.policy.PolicyEntity;
import com.genc.eghims.policy.PolicyService;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;

@Service
public class ReportService {

    @Autowired
    private EmployeeService employeeService;

    @Autowired
    private EnrollmentService enrollmentService;

    @Autowired
    private PolicyService policyService;

    private static final Logger logger = LoggerFactory.getLogger(ReportService.class);

    //Adds Employee details section to the PDF document. 
    private void addEmployeeSection(Document document) throws DocumentException {
    	logger.debug("Starting PDF generation for Employee data section.");    
    	document.add(new Paragraph("Employee Report"));
        document.add(new Paragraph(" "));    
        List<EmployeeEntity> employees = employeeService.getAllEmployeeDetails();
        logger.info("Fetched {} employees for report generation.", employees.size());
        for (EmployeeEntity employee : employees) {
            // Aggregated data: Count enrollments for each employee
            int enrollmentCount = enrollmentService.getEnrolledPolicies(employee.getEmployeeId()).size();
            
            document.add(new Paragraph("Employee ID: " + employee.getEmployeeId()));
            document.add(new Paragraph("Name: " + employee.getName()));
            document.add(new Paragraph("Designation: " + employee.getDesignation()));
            document.add(new Paragraph("Organization: " + employee.getOrganization().getOrganizationName()));
            document.add(new Paragraph("Email: " + employee.getEmail()));
            document.add(new Paragraph("Phone: " + employee.getPhone()));
            document.add(new Paragraph("Enrollment Count: " + enrollmentCount));
            document.add(new Paragraph("Address: " + employee.getAddress()));
            document.add(new Paragraph(" "));
        }
        logger.debug("Employee section PDF data fully prepared.");
    }

    // Adds Policy details section to the PDF document. 
    private void addPolicySection(Document document) throws DocumentException {
    	logger.debug("Starting PDF generation for Policy data section.");
        document.add(new Paragraph("Policy Report"));
        document.add(new Paragraph(" "));
        
        List<PolicyEntity> policies = policyService.getAllPolicies();
        logger.info("Fetched {} policies for report generation.", policies.size());
        for (PolicyEntity policy : policies) {
            document.add(new Paragraph("Policy ID: " + policy.getPolicyId()));
            document.add(new Paragraph("Policy Name: " + policy.getPolicyName()));
            document.add(new Paragraph("Policy Type: " + policy.getPolicyType()));
            document.add(new Paragraph("Coverage Amount: " + policy.getCoverageAmount()));
            document.add(new Paragraph("Base Premium: " + policy.getPremiumAmount()));
            document.add(new Paragraph(" "));
        }
        logger.debug("Policy section PDF data fully prepared.");
    }
    
    

    //Generates a PDF containing ONLY Employee data. 
    public byte[] generateEmployeeReportPdf() throws DocumentException {
    	logger.info("Initiating Employee Report PDF generation.");
        Document document = new Document(PageSize.A4);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(document, out);
        document.open();

        addEmployeeSection(document);

        document.close();
        logger.info("Employee Report PDF successfully generated.");
        return out.toByteArray();
    }

    // Generates a PDF containing ONLY Policy data. 
    public byte[] generatePolicyReportPdf() throws DocumentException {
    	logger.info("Initiating Policy Report PDF generation.");
        Document document = new Document(PageSize.A4);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        PdfWriter.getInstance(document, out);
        document.open();

        addPolicySection(document);

        document.close();
        logger.info("Policy Report PDF successfully generated.");
        return out.toByteArray();
    }
    
    // Excel Generation Methods
    //Generates a Excel containing ONLY Employee data. 

    public byte[] generateEmployeeReportExcel() throws IOException {
    	logger.info("Initiating Employee Report Excel generation.");
        Workbook workbook = new XSSFWorkbook();
        Sheet employeeSheet = workbook.createSheet("Employees");
        
        // Headers for Employee Report
        String[] empHeaders = {
            "Employee ID", "Name", "Designation", "Organization", "Email", "Phone", "Address", "Enrollment Count"
        };
        Row empHeaderRow = employeeSheet.createRow(0);
        for (int i = 0; i < empHeaders.length; i++) {
            empHeaderRow.createCell(i).setCellValue(empHeaders[i]);
        }

        List<EmployeeEntity> employees = employeeService.getAllEmployeeDetails();
        int empRowNum = 1;
        for (EmployeeEntity employee : employees) {
            Row row = employeeSheet.createRow(empRowNum++);
            int enrollmentCount = enrollmentService.getEnrolledPolicies(employee.getEmployeeId()).size();
            
            row.createCell(0).setCellValue(employee.getEmployeeId());
            row.createCell(1).setCellValue(employee.getName());
            row.createCell(2).setCellValue(employee.getDesignation());
            row.createCell(3).setCellValue(employee.getOrganization().getOrganizationName());
            row.createCell(4).setCellValue(employee.getEmail());
            row.createCell(5).setCellValue(employee.getPhone());
            row.createCell(6).setCellValue(employee.getAddress());
            row.createCell(7).setCellValue(enrollmentCount);
        }
        
        for (int i = 0; i < empHeaders.length; i++) {
            employeeSheet.autoSizeColumn(i);
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        workbook.write(out);
        workbook.close();
        logger.info("Employee Report Excel successfully generated.");
        return out.toByteArray();
    }
    
    // Generates a Excel containing ONLY Policy data. 
    public byte[] generatePolicyReportExcel() throws IOException {
    	logger.info("Initiating Policy Report Excel generation.");
        Workbook workbook = new XSSFWorkbook();
        Sheet policySheet = workbook.createSheet("Policies");
        
        // Headers for Policy Report
        String[] policyHeaders = {
            "Policy ID", "Policy Name", "Policy Type", "Coverage Amount", "Base Amount"
        };
        Row policyHeaderRow = policySheet.createRow(0);
        for (int i = 0; i < policyHeaders.length; i++) {
            policyHeaderRow.createCell(i).setCellValue(policyHeaders[i]);
        }

        List<PolicyEntity> policies = policyService.getAllPolicies();
        int policyRowNum = 1;
        for (PolicyEntity policy : policies) {
            Row row = policySheet.createRow(policyRowNum++);
            row.createCell(0).setCellValue(policy.getPolicyId());
            row.createCell(1).setCellValue(policy.getPolicyName());
            row.createCell(2).setCellValue(policy.getPolicyType().toString());
            row.createCell(3).setCellValue(policy.getCoverageAmount());
            row.createCell(4).setCellValue(policy.getPremiumAmount());
        }

        for (int i = 0; i < policyHeaders.length; i++) {
            policySheet.autoSizeColumn(i);
        }

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        workbook.write(out);
        workbook.close();
        logger.info("Policy Report Excel successfully generated.");
        return out.toByteArray();
    }
    
    //Core Routing Method
    public byte[] exportReport(String reportType, String format) throws Exception {
    	logger.info("Routing request for reportType: {} in format: {}", reportType, format);
        switch (reportType.toLowerCase()) {
            case "employee":
                return format.equalsIgnoreCase("pdf") ? generateEmployeeReportPdf() : generateEmployeeReportExcel();
            case "policy":
                return format.equalsIgnoreCase("pdf") ? generatePolicyReportPdf() : generatePolicyReportExcel();
            default:
            	logger.error("Unsupported report type requested: {}", reportType);
                throw new IllegalArgumentException("Unsupported report type: " + reportType);
        }
    }
}