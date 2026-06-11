// PDF Export Module for To-Do Task Manager

const PDFExportEngine = {
  exportAllTasks() {
    try {
      const { jsPDF } = window.jspdf;
      if (!jsPDF) {
        throw new Error('jsPDF library not loaded');
      }

      const tasks = StorageEngine.getTasks();
      const categories = StorageEngine.getCategories();
      const settings = StorageEngine.getSettings();

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.width;
      
      // Calculate Stats
      const total = tasks.length;
      const completed = tasks.filter(t => t.status === 'completed').length;
      const pending = total - completed;
      const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
      
      const highCount = tasks.filter(t => t.priority === 'high').length;
      const medCount = tasks.filter(t => t.priority === 'medium').length;
      const lowCount = tasks.filter(t => t.priority === 'low').length;

      // 1. Header Section (Premium Dark Banner)
      doc.setFillColor(15, 23, 42); // slate-900 (#0f172a)
      doc.rect(0, 0, pageWidth, 42, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text('MTDM TASK MANAGER', 15, 18);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(148, 163, 184); // slate-400
      doc.text('B.Tech CSE Portfolio Project - Productivity Report', 15, 26);
      
      const timestamp = new Date().toLocaleString();
      doc.text(`Generated: ${timestamp}`, pageWidth - 15, 26, { align: 'right' });

      // 2. Summary Cards Grid (Drawn manually)
      let startY = 52;
      doc.setFillColor(248, 250, 252); // slate-50 background for stats area
      doc.rect(15, startY, pageWidth - 30, 28, 'F');
      doc.setDrawColor(226, 232, 240); // slate-200 border
      doc.rect(15, startY, pageWidth - 30, 28, 'S');

      // Grid labels & values
      doc.setTextColor(71, 85, 105); // slate-600
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('TOTAL TASKS', 25, startY + 8);
      doc.text('COMPLETED', 65, startY + 8);
      doc.text('PENDING', 105, startY + 8);
      doc.text('COMPLETION RATE', 145, startY + 8);

      doc.setTextColor(15, 23, 42); // slate-900
      doc.setFontSize(16);
      doc.text(total.toString(), 25, startY + 20);
      doc.setTextColor(16, 185, 129); // emerald-500
      doc.text(completed.toString(), 65, startY + 20);
      doc.setTextColor(244, 63, 94); // rose-500
      doc.text(pending.toString(), 105, startY + 20);
      doc.setTextColor(99, 102, 241); // indigo-500
      doc.text(`${rate}%`, 145, startY + 20);

      // 3. Priority Breakdown
      let nextY = startY + 38;
      doc.setTextColor(71, 85, 105); // slate-600
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Priority Breakdown:   High: ${highCount}   |   Medium: ${medCount}   |   Low: ${lowCount}`, 15, nextY);

      // 4. Task Table (Using jsPDF AutoTable Plugin)
      const tableRows = tasks.map((task, idx) => {
        let statusText = 'Pending';
        if (task.status === 'completed') statusText = 'Completed';
        else if (task.status === 'inprogress') statusText = 'In Progress';

        return [
          (idx + 1).toString(),
          task.title,
          task.category,
          task.priority.toUpperCase(),
          task.dueDate || 'No Date',
          statusText
        ];
      });

      doc.autoTable({
        startY: nextY + 6,
        head: [['#', 'Task Title', 'Category', 'Priority', 'Due Date', 'Status']],
        body: tableRows,
        theme: 'striped',
        headStyles: {
          fillColor: [79, 70, 229], // Indigo-600 (#4f46e5)
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 10
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        columnStyles: {
          0: { cellWidth: 10, align: 'center' },
          1: { cellWidth: 75 },
          2: { cellWidth: 25 },
          3: { cellWidth: 25, align: 'center' },
          4: { cellWidth: 25, align: 'center' },
          5: { cellWidth: 25, align: 'center' }
        },
        didParseCell: function(data) {
          // Highlight priority text colors
          if (data.column.index === 3 && data.cell.section === 'body') {
            const priority = data.cell.raw;
            if (priority === 'HIGH') {
              data.cell.styles.textColor = [220, 38, 38]; // Red-600
              data.cell.styles.fontStyle = 'bold';
            } else if (priority === 'MEDIUM') {
              data.cell.styles.textColor = [217, 119, 6]; // Amber-600
            } else {
              data.cell.styles.textColor = [5, 150, 105]; // Emerald-600
            }
          }
          // Highlight completed tasks
          if (data.column.index === 5 && data.cell.section === 'body') {
            const status = data.cell.raw;
            if (status === 'Completed') {
              data.cell.styles.textColor = [5, 150, 105];
              data.cell.styles.fontStyle = 'bold';
            } else if (status === 'In Progress') {
              data.cell.styles.textColor = [37, 99, 235]; // Blue-600
            }
          }
        },
        margin: { left: 15, right: 15 },
        styles: {
          font: 'helvetica',
          fontSize: 9,
          cellPadding: 4
        }
      });

      // 5. Footer Page Numbers
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text(
          `Page ${i} of ${totalPages}  |  MTDM Task Manager Report  |  Designed for B.Tech CSE Portfolio`,
          pageWidth / 2,
          doc.internal.pageSize.height - 10,
          { align: 'center' }
        );
      }

      // Save PDF
      doc.save(`mtdm-task-report-${new Date().toISOString().split('T')[0]}.pdf`);
      return true;
    } catch (error) {
      console.error('PDF generation failed:', error);
      alert('Error generating PDF. Please ensure all libraries are fully loaded and try again.');
      return false;
    }
  }
};
