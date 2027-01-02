SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[DefectResult] (
    [Lot] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Seq] smallint NOT NULL,
    [Defect] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Qty] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_DefectResult] PRIMARY KEY CLUSTERED ([Lot] ASC, [Seq] ASC, [Defect] ASC)
);
GO
